# SPDX-License-Identifier: MIT
"""AI-WORK-LAB project storage lifecycle: tasks, leases, build cache, CAS, GC.

This module is deliberately AI-WORK-LAB-only.  Its storage owner is the Git
COMMON project root (the main checkout for every linked worktree), so one
ledger describes the project, while each task records the worktree it came
from as its source identity.  The state lives under
``<common-root>/.project-local/aiwork-storage`` -- never in AAOS, never in a
user's product data database, and never outside the repository.

What it offers, in one lightweight standard-library implementation:

* **Atomic ledger** -- a single JSON document guarded by a real OS file lock
  (``msvcrt.locking`` on Windows, ``flock`` on POSIX) plus an in-process lock
  for threads, written with a same-directory temp file and ``os.replace``.
  Tasks and leases can be ``active``/``finished``/``failed``/``cancelled``/
  ``expired``/``archived``/``pinned`` (``cleaning`` is a transient internal
  state).
* **Conservative garbage collection** -- ``plan`` is a dry run naming every
  exact path and the reason it is or is not reclaimable.  Only a ``finished``,
  regenerable, successful scratch directory older than the grace period is
  ever deleted.  ``pinned`` tasks, tasks referenced by another task, active
  tasks or leases, failed tasks, tasks marked ``unique_evidence`` and paths
  overlapping protected evidence are refused.  Deletion reuses
  ``scripts/sandbox_cleanup.py``'s immediate preflight (reparse points, DELETE
  access, open handles).
* **PID liveness with start identity** -- a stored PID is only treated as the
  same live process when the process creation token still matches, so a
  recycled PID cannot pin a scratch forever.  File occupancy is probed on
  Windows with a zero-share open; on POSIX it is a documented best-effort
  ``False`` (the preflight still refuses a directory that cannot be removed).
* **Leases** -- named, leased by holder/PID, expiring leases are marked
  ``expired`` and ``needs_review``; nothing is killed and an expired lease does
  not silently make a task deletable.
* **Content-addressed store** -- SHA-256 hex validated paths (no traversal),
  streaming hash on read, atomic same-filesystem commit, and corrupt objects
  are moved into ``cas/quarantine`` with a sidecar record instead of being
  returned.  ``restore --object DIGEST --from FILE`` restores a missing or
  quarantined object from a byte-identical trusted copy.
* **CLI** -- ``status``, ``plan``, ``gc [--apply]``, ``verify``, ``restore``,
  ``reap-leases``.  The default is always a dry run.
"""
from __future__ import annotations

import argparse
import copy
import ctypes
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import stat
import subprocess
import sys
import threading
import time
from contextlib import contextmanager
from dataclasses import dataclass

try:  # imported as scripts.project_storage
    from scripts import sandbox_cleanup
except ImportError:  # executed directly: scripts/ is sys.path[0]
    import sandbox_cleanup

SCHEMA = "aiwork.project-storage/v1"
BUILD_CACHE_SCHEMA = "aiwork.build-cache-entry/v1"
PLAN_SCHEMA = "aiwork.project-storage.plan/v1"
STORAGE_RELATIVE = Path(".project-local") / "aiwork-storage"
VALID_STATES = frozenset({
    "active", "finished", "failed", "cancelled", "expired", "archived", "pinned",
    "cleaning",
})
DEFAULT_GRACE_SECONDS = 24.0 * 3600.0
_SHA256 = re.compile(r"^[0-9a-f]{64}$")
_TASK_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$")
_OBJECT_SLOTS = ("objects", "sha256")


class StorageError(RuntimeError):
    """Base error for anything this module refuses to do."""


class StorageOwnerError(StorageError):
    pass


class StorageBusy(StorageError):
    pass


class MissingObject(StorageError):
    def __init__(self, digest: str):
        super().__init__("CACHE_MISSING:" + digest)
        self.digest = digest


class CorruptObject(StorageError):
    def __init__(self, digest: str, observed_sha256: str, quarantine_path: str | None):
        super().__init__("CACHE_CORRUPT:%s (observed %s, quarantined at %s)"
                         % (digest, observed_sha256, quarantine_path))
        self.digest = digest
        self.observed_sha256 = observed_sha256
        self.quarantine_path = quarantine_path


class HashMismatch(StorageError):
    pass


class LeaseHeld(StorageError):
    def __init__(self, name: str, holder: str | None):
        super().__init__("LEASE_HELD:%s holder=%s" % (name, holder))
        self.name = name
        self.holder = holder


def python_launcher(path: str | Path) -> Path:
    """Return an absolute launcher without dereferencing a virtual environment."""
    return Path(os.path.abspath(path))


def _iso(epoch: float | None = None) -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() if epoch is None else epoch))


def _git_output(cwd: Path, *args: str) -> str | None:
    try:
        completed = subprocess.run(
            ["git", "-C", str(cwd), *args], capture_output=True, text=True,
            encoding="utf-8", errors="replace", timeout=30)
    except (OSError, subprocess.SubprocessError):
        return None
    if completed.returncode != 0:
        return None
    return completed.stdout.strip()


@dataclass(frozen=True)
class ProjectRoots:
    """The Git common owner, the worktree this process came from, and state."""

    common_root: Path
    worktree_root: Path
    storage_root: Path


def discover_roots(worktree: Path | None = None) -> ProjectRoots:
    """Resolve the storage owner from the Git common directory.

    Raises rather than falling back to a temp dir or a user profile: a ledger
    without a Git owner is exactly the cross-project state leak this module is
    supposed to prevent.
    """
    start = Path(worktree or Path.cwd()).resolve()
    toplevel = _git_output(start, "rev-parse", "--show-toplevel")
    if not toplevel:
        raise StorageOwnerError(
            "STORAGE_OWNER_UNRESOLVED: %s is not inside a Git worktree; "
            "AI-WORK-LAB storage requires a Git common project root" % start)
    worktree_root = Path(toplevel).resolve()
    common = _git_output(worktree_root, "rev-parse", "--path-format=absolute",
                         "--git-common-dir")
    if not common:
        common = _git_output(worktree_root, "rev-parse", "--git-common-dir")
    if not common:
        raise StorageOwnerError("STORAGE_OWNER_UNRESOLVED: git common dir is unknown")
    common_path = Path(common)
    if not common_path.is_absolute():
        common_path = (worktree_root / common_path).resolve()
    else:
        common_path = common_path.resolve()
    common_root = common_path.parent if common_path.name == ".git" else common_path
    return ProjectRoots(common_root=common_root, worktree_root=worktree_root,
                        storage_root=common_root / STORAGE_RELATIVE)


# ---------------------------------------------------------------- file locking
_LOCK_REGISTRY: dict[str, threading.RLock] = {}
_LOCK_REGISTRY_GUARD = threading.Lock()


def _thread_lock_for(path: Path) -> threading.RLock:
    key = os.path.normcase(os.path.abspath(os.fspath(path)))
    with _LOCK_REGISTRY_GUARD:
        lock = _LOCK_REGISTRY.get(key)
        if lock is None:
            lock = threading.RLock()
            _LOCK_REGISTRY[key] = lock
        return lock


class FileLock:
    """Exclusive cross-process + cross-thread lock for one lock file."""

    def __init__(self, path: Path, timeout: float = 60.0):
        self.path = Path(path)
        self.timeout = float(timeout)
        self.fd: int | None = None
        self.thread_lock = _thread_lock_for(self.path)

    def __enter__(self) -> "FileLock":
        self.thread_lock.acquire()
        try:
            self._acquire()
        except BaseException:
            self.thread_lock.release()
            raise
        return self

    def _acquire(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        fd = os.open(str(self.path), os.O_RDWR | os.O_CREAT, 0o600)
        try:
            if os.name == "nt" and os.fstat(fd).st_size == 0:
                # msvcrt.locking locks a byte range; give it a byte to lock.
                os.write(fd, b"\0")
            deadline = time.monotonic() + self.timeout
            while True:
                try:
                    self._try_lock(fd)
                    self.fd = fd
                    return
                except BlockingIOError as error:
                    if time.monotonic() >= deadline:
                        raise StorageBusy("STORAGE_LOCK_TIMEOUT:%s" % self.path) from error
                    time.sleep(0.02)
        except BaseException:
            os.close(fd)
            raise

    @staticmethod
    def _try_lock(fd: int) -> None:
        if os.name == "nt":
            import msvcrt
            os.lseek(fd, 0, os.SEEK_SET)
            try:
                msvcrt.locking(fd, msvcrt.LK_NBLCK, 1)
            except OSError as error:
                raise BlockingIOError(str(error)) from error
        else:
            import fcntl
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except OSError as error:
                raise BlockingIOError(str(error)) from error

    def __exit__(self, *_exc) -> None:
        try:
            if self.fd is not None:
                fd = self.fd
                self.fd = None
                try:
                    if os.name == "nt":
                        import msvcrt
                        os.lseek(fd, 0, os.SEEK_SET)
                        msvcrt.locking(fd, msvcrt.LK_UNLCK, 1)
                    else:
                        import fcntl
                        fcntl.flock(fd, fcntl.LOCK_UN)
                finally:
                    os.close(fd)
        finally:
            self.thread_lock.release()


def _atomic_write_json(path: Path, document: dict) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.parent / (path.name + ".tmp-" + secrets.token_hex(8))
    try:
        with open(temp, "w", encoding="utf-8", newline="\n") as handle:
            json.dump(document, handle, ensure_ascii=False, indent=2, sort_keys=True)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temp, path)
    finally:
        try:
            if temp.exists():
                temp.unlink()
        except OSError:
            pass


# --------------------------------------------------------- process / occupancy
def process_start_token(pid: int | None) -> str:
    """An OS process-creation token, so a reused PID is not the same process."""
    if pid is None:
        return ""
    try:
        pid = int(pid)
    except (TypeError, ValueError):
        return ""
    if pid <= 0:
        return ""
    if os.name == "nt":
        try:
            from ctypes import wintypes
            kernel = ctypes.WinDLL("kernel32", use_last_error=True)
            open_process = kernel.OpenProcess
            open_process.argtypes = (wintypes.DWORD, wintypes.BOOL, wintypes.DWORD)
            open_process.restype = wintypes.HANDLE
            handle = open_process(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
            if not handle:
                return ""
            try:
                class FILETIME(ctypes.Structure):
                    _fields_ = [("dwLowDateTime", wintypes.DWORD),
                                ("dwHighDateTime", wintypes.DWORD)]
                creation, exit_time, kernel_time, user_time = (
                    FILETIME(), FILETIME(), FILETIME(), FILETIME())
                ok = kernel.GetProcessTimes(
                    wintypes.HANDLE(handle), ctypes.byref(creation),
                    ctypes.byref(exit_time), ctypes.byref(kernel_time),
                    ctypes.byref(user_time))
                if not ok:
                    return ""
                return str((int(creation.dwHighDateTime) << 32) | int(creation.dwLowDateTime))
            finally:
                kernel.CloseHandle(wintypes.HANDLE(handle))
        except (OSError, AttributeError, ValueError):
            return ""
    try:
        text = Path("/proc/%d/stat" % pid).read_text(encoding="utf-8", errors="replace")
        closing = text.rfind(")")
        if closing < 0:
            return ""
        fields = text[closing + 2:].split()
        return fields[19] if len(fields) > 19 else ""  # field 22 = starttime
    except OSError:
        return ""


def pid_alive(pid: int | None, start_token: str | None = None) -> bool:
    """True only for a live process whose creation token still matches."""
    if pid is None:
        return False
    try:
        pid = int(pid)
    except (TypeError, ValueError):
        return False
    if pid <= 0:
        return False
    if os.name == "nt":
        try:
            from ctypes import wintypes
            kernel = ctypes.WinDLL("kernel32", use_last_error=True)
            open_process = kernel.OpenProcess
            open_process.argtypes = (wintypes.DWORD, wintypes.BOOL, wintypes.DWORD)
            open_process.restype = wintypes.HANDLE
            handle = open_process(0x1000, False, pid)
            if not handle:
                # Access denied still means a process exists: protect conservatively.
                return ctypes.get_last_error() == 5
            try:
                code = wintypes.DWORD()
                if not kernel.GetExitCodeProcess(wintypes.HANDLE(handle), ctypes.byref(code)):
                    return False
                if int(code.value) != 259:  # STILL_ACTIVE
                    return False
                if start_token:
                    current = process_start_token(pid)
                    if current and current != str(start_token):
                        return False
                return True
            finally:
                kernel.CloseHandle(wintypes.HANDLE(handle))
        except (OSError, AttributeError, ValueError):
            return False
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    except OSError:
        return False
    if start_token:
        current = process_start_token(pid)
        if current and current != str(start_token):
            return False
    return True


def path_in_use(path: Path) -> bool:
    """Best-effort open-handle probe.

    Windows: a zero-share CreateFile on every file reports sharing/lock
    violations (and access denial, conservatively).  POSIX offers no portable
    equivalent here, so it returns False and deletion still goes through
    sandbox_cleanup's access preflight.
    """
    if os.name != "nt":
        return False
    try:
        from ctypes import wintypes
        kernel = ctypes.WinDLL("kernel32", use_last_error=True)
        create = kernel.CreateFileW
        create.argtypes = (wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD,
                           ctypes.c_void_p, wintypes.DWORD, wintypes.DWORD,
                           wintypes.HANDLE)
        create.restype = wintypes.HANDLE
        close = kernel.CloseHandle
        close.argtypes = (wintypes.HANDLE,)
        close.restype = wintypes.BOOL
        invalid = ctypes.c_void_p(-1).value
        access_denied, sharing_violation, lock_violation = 5, 32, 33

        def locked(file_path: Path) -> bool:
            handle = create(str(sandbox_cleanup.win_long_safe(file_path)), 0x80000000,
                            0, None, 3, 0x80, None)
            if handle == invalid:
                return ctypes.get_last_error() in (access_denied, sharing_violation,
                                                   lock_violation)
            close(handle)
            return False

        candidate = Path(path)
        if candidate.is_file() or candidate.is_symlink():
            return locked(candidate)
        for dirpath, _dirnames, filenames in os.walk(candidate, followlinks=False):
            for name in filenames:
                if locked(Path(dirpath) / name):
                    return True
        return False
    except (OSError, AttributeError, ValueError):
        return False


# ----------------------------------------------------------- safe scratch paths
def _scratch_root_allowed(root: Path, worktree: Path) -> bool:
    """Managed scratch lives only in task-runtime or build/<run>/tmp."""
    try:
        root_resolved = Path(root).resolve()
        worktree_resolved = Path(worktree).resolve()
        relative = root_resolved.relative_to(worktree_resolved)
    except (OSError, ValueError):
        return False
    parts = relative.parts
    if any(part in ("", "..") for part in parts):
        return False
    if len(parts) >= 3 and parts[:2] == (".project-local", "task-runtime"):
        return True
    if (len(parts) >= 4 and parts[:2] == (".project-local", "build")
            and parts[3] == "tmp"):
        return True
    return False


def _paths_overlap(first: Path, second: Path) -> bool:
    try:
        a = Path(os.path.abspath(os.fspath(first)))
        b = Path(os.path.abspath(os.fspath(second)))
    except (TypeError, ValueError):
        return False
    return a == b or a in b.parents or b in a.parents


def _path_size(path: Path) -> int:
    total = 0
    try:
        if Path(path).is_file():
            return Path(path).stat().st_size
        for dirpath, _dirnames, filenames in os.walk(path, followlinks=False):
            for name in filenames:
                try:
                    total += os.lstat(os.path.join(dirpath, name)).st_size
                except OSError:
                    pass
    except OSError:
        pass
    return total


def _remove_scratch_path(path: Path, scratch_root: Path) -> tuple[bool, str | None]:
    """Remove one scratch path through sandbox_cleanup's immediate preflight."""
    candidate = Path(os.path.abspath(os.fspath(path)))
    root = Path(scratch_root).resolve()
    try:
        resolved = candidate.resolve() if os.path.lexists(candidate) else candidate
    except OSError as error:
        return False, "PATH_RESOLVE_FAILED:%s" % error
    if not (candidate == root or root in candidate.parents
            or resolved == root or root in resolved.parents):
        return False, "PATH_OUTSIDE_SCRATCH_ROOT:%s" % candidate
    if not os.path.lexists(candidate):
        return True, None
    reason = sandbox_cleanup.undeletable_reason(candidate)
    if reason:
        return False, reason
    try:
        if candidate.is_dir() and not candidate.is_symlink():
            shutil.rmtree(sandbox_cleanup.win_long_safe(candidate),
                          onerror=sandbox_cleanup.clear_read_only)
        else:
            try:
                os.chmod(candidate, stat.S_IWRITE)
            except OSError:
                pass
            os.unlink(candidate)
    except OSError as error:
        return False, "%s: %s" % (type(error).__name__, error)
    if os.path.lexists(candidate):
        return False, "PATH_STILL_EXISTS_AFTER_REMOVE"
    return True, None


# Public aliases used by the build/verify launchers.
remove_scratch_path = _remove_scratch_path
atomic_write_json = _atomic_write_json


# ------------------------------------------------------------ content-addressed
class ContentAddressedStore:
    """SHA-256 CAS: validated paths, atomic commits, corruption quarantine."""

    def __init__(self, root: Path):
        self.root = Path(root)
        self.objects_dir = self.root.joinpath(*_OBJECT_SLOTS)
        self.quarantine_dir = self.root / "quarantine"
        self.tmp_dir = self.root / "tmp"
        self.lock_path = self.root / "cas.lock"

    @staticmethod
    def validate_digest(digest: str) -> str:
        if not isinstance(digest, str) or not _SHA256.fullmatch(digest):
            raise ValueError("invalid sha256 digest (only 64 lowercase hex chars accepted)")
        return digest

    def object_path(self, digest: str) -> Path:
        self.validate_digest(digest)
        return self.objects_dir / digest[:2] / digest

    def _quarantine_locked(self, digest: str, reason: str,
                           observed_sha256: str | None = None) -> str | None:
        target = self.object_path(digest)
        if not target.exists():
            return None
        self.quarantine_dir.mkdir(parents=True, exist_ok=True)
        token = secrets.token_hex(6)
        destination = self.quarantine_dir / (
            "%s.%d.%s.corrupt" % (digest, int(time.time()), token))
        try:
            os.replace(target, destination)
        except OSError:
            return None
        _atomic_write_json(destination.with_name(destination.name + ".json"), {
            "schema": "aiwork.cas-quarantine/v1",
            "digest": digest,
            "reason": reason,
            "observed_sha256": observed_sha256,
            "quarantined_at": _iso(),
            "object_path": str(target),
            "quarantine_path": str(destination),
        })
        return str(destination)

    def put_bytes(self, data: bytes) -> str:
        digest = hashlib.sha256(data).hexdigest()
        with FileLock(self.lock_path):
            target = self.object_path(digest)
            target.parent.mkdir(parents=True, exist_ok=True)
            if target.is_file():
                try:
                    if hashlib.sha256(target.read_bytes()).hexdigest() == digest:
                        return digest
                except OSError:
                    pass
                self._quarantine_locked(digest, "invalid_existing_object")
            self.tmp_dir.mkdir(parents=True, exist_ok=True)
            temp = self.tmp_dir / ("put-" + secrets.token_hex(8) + ".tmp")
            try:
                with open(temp, "wb") as handle:
                    handle.write(data)
                    handle.flush()
                    os.fsync(handle.fileno())
                os.replace(temp, target)
            finally:
                try:
                    if temp.exists():
                        temp.unlink()
                except OSError:
                    pass
            if hashlib.sha256(target.read_bytes()).hexdigest() != digest:
                raise StorageError("CAS_COMMIT_VERIFY_FAILED:" + digest)
            return digest

    def put_file(self, path: Path) -> str:
        return self.put_bytes(Path(path).read_bytes())

    def get_bytes(self, digest: str) -> bytes:
        target = self.object_path(digest)
        with FileLock(self.lock_path):
            if not target.is_file():
                raise MissingObject(digest)
            try:
                data = target.read_bytes()
            except OSError as error:
                raise StorageError("CAS_READ_FAILED:%s (%s)" % (digest, error)) from error
            observed = hashlib.sha256(data).hexdigest()
            if observed != digest:
                quarantined = self._quarantine_locked(digest, "sha256_mismatch",
                                                      observed_sha256=observed)
                raise CorruptObject(digest, observed, quarantined)
            return data

    def quarantine(self, digest: str, reason: str = "manual") -> str | None:
        with FileLock(self.lock_path):
            target = self.object_path(digest)
            observed = None
            try:
                if target.is_file():
                    observed = hashlib.sha256(target.read_bytes()).hexdigest()
            except OSError:
                pass
            return self._quarantine_locked(digest, reason, observed)

    def verify_digest(self, digest: str) -> dict:
        target = self.object_path(digest)
        entry = {"digest": digest, "path": str(target), "exists": target.is_file(),
                 "valid": False, "observed_sha256": None}
        if target.is_file():
            try:
                entry["observed_sha256"] = hashlib.sha256(target.read_bytes()).hexdigest()
                entry["valid"] = entry["observed_sha256"] == digest
            except OSError as error:
                entry["error"] = "%s: %s" % (type(error).__name__, error)
        return entry

    def is_valid(self, digest: str) -> bool:
        try:
            return bool(self.verify_digest(digest)["valid"])
        except ValueError:
            return False

    def verify_all(self, *, quarantine: bool = True) -> dict:
        with FileLock(self.lock_path):
            objects = []
            if self.objects_dir.is_dir():
                for bucket in sorted(self.objects_dir.iterdir()):
                    if not bucket.is_dir():
                        continue
                    for entry in sorted(bucket.iterdir()):
                        if not entry.is_file() or not _SHA256.fullmatch(entry.name):
                            continue
                        try:
                            observed = hashlib.sha256(entry.read_bytes()).hexdigest()
                        except OSError as error:
                            objects.append({"digest": entry.name, "path": str(entry),
                                            "valid": False,
                                            "error": "%s: %s" % (type(error).__name__, error)})
                            continue
                        objects.append({"digest": entry.name, "path": str(entry),
                                        "valid": observed == entry.name,
                                        "observed_sha256": observed})
            corrupt = [row for row in objects if not row["valid"]]
            quarantined = []
            if quarantine:
                for row in corrupt:
                    if row.get("observed_sha256") is None:
                        continue
                    destination = self._quarantine_locked(
                        row["digest"], "verify_all_sha256_mismatch",
                        observed_sha256=row["observed_sha256"])
                    row["quarantine_path"] = destination
                    if destination:
                        quarantined.append(destination)
            return {"root": str(self.root), "checked": len(objects),
                    "valid": len(objects) - len(corrupt), "corrupt": corrupt,
                    "quarantined": quarantined,
                    "ok": not corrupt}

    def restore_object(self, digest: str, source: Path) -> dict:
        data = Path(source).read_bytes()
        observed = hashlib.sha256(data).hexdigest()
        if observed != digest:
            raise HashMismatch("RESTORE_SOURCE_HASH_MISMATCH: expected %s got %s"
                               % (digest, observed))
        stored = self.put_bytes(data)
        return {"digest": stored, "path": str(self.object_path(stored)),
                "source": str(Path(source)), "verified": True}


# ---------------------------------------------------------------------- storage
class ProjectStorage:
    def __init__(self, roots: ProjectRoots):
        self.roots = roots
        self.storage_root = Path(roots.storage_root)
        self.ledger_path = self.storage_root / "ledger.json"
        self.lock_path = self.storage_root / "ledger.lock"
        self.cas = ContentAddressedStore(self.storage_root / "cas")

    @classmethod
    def open(cls, worktree: Path | None = None) -> "ProjectStorage":
        return cls(discover_roots(worktree))

    @classmethod
    def at(cls, worktree_root: Path, storage_root: Path | None = None) -> "ProjectStorage":
        """Explicit-root constructor for tests; production code uses ``open``."""
        worktree = Path(worktree_root).resolve()
        storage = (Path(storage_root).resolve() if storage_root
                   else worktree / STORAGE_RELATIVE)
        return cls(ProjectRoots(common_root=worktree, worktree_root=worktree,
                                storage_root=storage))

    # -- ledger ------------------------------------------------------------
    def _empty_ledger(self) -> dict:
        now = _iso()
        return {
            "schema": SCHEMA,
            "owner": {"git_common_root": str(self.roots.common_root),
                      "storage_root": str(self.storage_root)},
            "revision": 0, "created_at": now, "updated_at": now,
            "tasks": {}, "leases": {}, "build_cache": {}, "invalidations": [],
        }

    def _read_ledger(self) -> dict:
        if not self.ledger_path.exists():
            return self._empty_ledger()
        try:
            document = json.loads(self.ledger_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as error:
            raise StorageError("LEDGER_UNREADABLE:%s (%s)" % (self.ledger_path, error)) from error
        if not isinstance(document, dict) or document.get("schema") != SCHEMA:
            raise StorageError("LEDGER_SCHEMA_UNEXPECTED:%s" % self.ledger_path)
        for key in ("tasks", "leases", "build_cache"):
            document.setdefault(key, {})
        document.setdefault("invalidations", [])
        return document

    def _write_ledger(self, document: dict) -> None:
        document["revision"] = int(document.get("revision", 0)) + 1
        document["updated_at"] = _iso()
        _atomic_write_json(self.ledger_path, document)

    @contextmanager
    def _mutate(self):
        with FileLock(self.lock_path):
            document = self._read_ledger()
            yield document
            self._write_ledger(document)

    def _git_head(self) -> str:
        return _git_output(self.roots.worktree_root, "rev-parse", "HEAD") or ""

    # -- tasks -------------------------------------------------------------
    def register_task(self, *, kind: str, paths, task_id: str | None = None,
                      state: str = "active", regenerable: bool = False,
                      pinned: bool = False, protect_paths=(),
                      references=(), unique_evidence: bool = False,
                      scratch_root: Path | None = None, metadata: dict | None = None,
                      pid: int | None = None, pid_start: str | None = None,
                      lease_id: str | None = None) -> dict:
        if state not in VALID_STATES:
            raise ValueError("invalid task state: %s" % state)
        worktree = self.roots.worktree_root.resolve()
        normalized = [str(Path(p).resolve()) for p in paths]
        protect = [str(Path(p).resolve()) for p in protect_paths]
        scratch_text = None
        if scratch_root is not None:
            scratch = Path(scratch_root).resolve()
            if not _scratch_root_allowed(scratch, worktree):
                raise ValueError(
                    "scratch_root is not a managed scratch root inside %s: %s"
                    % (worktree, scratch))
            for raw in normalized:
                candidate = Path(raw)
                if not (candidate == scratch or scratch in candidate.parents):
                    raise ValueError("task path is outside its scratch_root: %s" % candidate)
            scratch_text = str(scratch)
        if task_id is None:
            slug = re.sub(r"[^A-Za-z0-9._-]+", "-", kind).strip("-")[:40] or "task"
            task_id = "%s-%s-%s" % (slug, time.strftime("%Y%m%dT%H%M%SZ", time.gmtime()),
                                    secrets.token_hex(4))
        if not isinstance(task_id, str) or not _TASK_ID.match(task_id):
            raise ValueError("invalid task id (single local name required): %r" % (task_id,))
        actual_pid = os.getpid() if pid is None else int(pid)
        token = (process_start_token(actual_pid) if pid_start is None else str(pid_start))
        now = time.time()
        with self._mutate() as ledger:
            if task_id in ledger["tasks"]:
                raise StorageError("TASK_EXISTS:%s" % task_id)
            record = {
                "id": task_id, "kind": kind, "state": state,
                "pinned": bool(pinned), "regenerable": bool(regenerable),
                "unique_evidence": bool(unique_evidence),
                "paths": normalized, "protect_paths": protect,
                "references": [str(r) for r in references],
                "scratch_root": scratch_text,
                "pid": actual_pid, "pid_start": token,
                "worktree": str(worktree), "head": self._git_head(),
                "lease_id": lease_id,
                "created_at": now, "created_at_iso": _iso(now),
                "updated_at": now, "finished_at": None, "finished_at_iso": None,
                "archived_at": None, "needs_review": False,
                "metadata": dict(metadata or {}),
                "cleanup": None,
                "history": [{"at": now, "at_iso": _iso(now), "state": state,
                             "detail": "registered"}],
            }
            ledger["tasks"][task_id] = record
            return copy.deepcopy(record)

    def task(self, task_id: str) -> dict:
        with FileLock(self.lock_path):
            document = self._read_ledger()
            if task_id not in document["tasks"]:
                raise StorageError("TASK_NOT_FOUND:%s" % task_id)
            return copy.deepcopy(document["tasks"][task_id])

    def update_task(self, task_id: str, *, state: str | None = None,
                    detail: str | None = None, **changes) -> dict:
        allowed = {"pinned", "regenerable", "unique_evidence", "references",
                   "protect_paths", "metadata", "needs_review", "scratch_root"}
        unknown = set(changes) - allowed
        if unknown:
            raise ValueError("unsupported task fields: %s" % sorted(unknown))
        if state is not None and state not in VALID_STATES:
            raise ValueError("invalid task state: %s" % state)
        with self._mutate() as ledger:
            record = ledger["tasks"].get(task_id)
            if record is None:
                raise StorageError("TASK_NOT_FOUND:%s" % task_id)
            now = time.time()
            if state is not None and state != record.get("state"):
                record["state"] = state
                record["history"].append({"at": now, "at_iso": _iso(now),
                                          "state": state, "detail": detail})
                if state in ("finished", "failed", "cancelled", "expired",
                             "archived", "pinned") and record.get("finished_at") is None:
                    record["finished_at"] = now
                    record["finished_at_iso"] = _iso(now)
            if "pinned" in changes:
                record["pinned"] = bool(changes["pinned"])
            if "regenerable" in changes:
                record["regenerable"] = bool(changes["regenerable"])
            if "unique_evidence" in changes:
                record["unique_evidence"] = bool(changes["unique_evidence"])
            if "needs_review" in changes:
                record["needs_review"] = bool(changes["needs_review"])
            if "references" in changes:
                record["references"] = [str(r) for r in changes["references"]]
            if "protect_paths" in changes:
                record["protect_paths"] = [str(Path(p).resolve())
                                           for p in changes["protect_paths"]]
            if "metadata" in changes:
                record["metadata"] = dict(changes["metadata"] or {})
            if "scratch_root" in changes:
                scratch = Path(changes["scratch_root"]).resolve()
                if not _scratch_root_allowed(scratch, Path(record["worktree"])):
                    raise ValueError("scratch_root is not a managed scratch root: %s" % scratch)
                record["scratch_root"] = str(scratch)
            record["updated_at"] = now
            record["updated_at_iso"] = _iso(now)
            if detail is not None:
                record["detail"] = detail
            return copy.deepcopy(record)

    def finish_task(self, task_id: str, *, state: str = "finished",
                    detail: str | None = None, **changes) -> dict:
        return self.update_task(task_id, state=state, detail=detail, **changes)

    def cancel_task(self, task_id: str, detail: str | None = None) -> dict:
        return self.update_task(task_id, state="cancelled", detail=detail,
                                needs_review=True)

    def settle_task(self, task_id: str, *, succeeded: bool,
                    keep_scratch: bool = False, detail: str | None = None) -> dict:
        """Record the terminal outcome of a task and reclaim successful scratch.

        Failure keeps the scratch for diagnosis (state ``failed``, protected).
        Success deletes only a validated managed scratch root through
        sandbox_cleanup and marks the task ``archived`` (report/evidence paths
        are outside the scratch and are never touched).  ``keep_scratch`` pins
        it instead.  A refused removal leaves the task ``finished`` with
        ``needs_review`` so a later dry-run/gc can show why.
        """
        with self._mutate() as ledger:
            record = ledger["tasks"].get(task_id)
            if record is None:
                raise StorageError("TASK_NOT_FOUND:%s" % task_id)
            now = time.time()
            record["detail"] = detail
            record["updated_at"] = now
            record["updated_at_iso"] = _iso(now)
            if not succeeded:
                record["state"] = "failed"
                record["finished_at"] = record.get("finished_at") or now
                record["finished_at_iso"] = _iso(record["finished_at"])
                record["cleanup"] = {"removed": False, "kept": True,
                                     "paths": list(record.get("paths") or []),
                                     "reason": "task_failed_scratch_kept"}
                record["history"].append({"at": now, "at_iso": _iso(now),
                                          "state": "failed", "detail": detail})
                return copy.deepcopy(record)
            if keep_scratch or record.get("pinned"):
                record["state"] = "pinned"
                record["pinned"] = True
                record["finished_at"] = record.get("finished_at") or now
                record["finished_at_iso"] = _iso(record["finished_at"])
                record["cleanup"] = {"removed": False, "kept": True,
                                     "paths": list(record.get("paths") or []),
                                     "reason": "keep_scratch_requested"}
                record["history"].append({"at": now, "at_iso": _iso(now),
                                          "state": "pinned", "detail": detail})
                return copy.deepcopy(record)
            scratch_root = record.get("scratch_root")
            worktree = Path(record.get("worktree") or self.roots.worktree_root)
            if not scratch_root or not _scratch_root_allowed(Path(scratch_root), worktree):
                record["state"] = "finished"
                record["needs_review"] = True
                record["finished_at"] = record.get("finished_at") or now
                record["finished_at_iso"] = _iso(record["finished_at"])
                record["cleanup"] = {"removed": False, "kept": True,
                                     "paths": list(record.get("paths") or []),
                                     "reason": "scratch_root_not_allowed"}
                record["history"].append({"at": now, "at_iso": _iso(now),
                                          "state": "finished",
                                          "detail": "scratch_root_not_allowed"})
                return copy.deepcopy(record)
            protected = [Path(raw) for raw in (record.get("protect_paths") or [])]
            overlaps = [{"path": raw, "protected": str(protected_path)}
                        for raw in (record.get("paths") or [])
                        for protected_path in protected
                        if _paths_overlap(Path(raw), protected_path)]
            if overlaps:
                # Never remove a scratch that contains a registered protected
                # evidence path (reports, wheels, ledgers). The caller must put
                # the report outside the scratch; this is the defensive backstop.
                record["state"] = "finished"
                record["needs_review"] = True
                record["finished_at"] = record.get("finished_at") or now
                record["finished_at_iso"] = _iso(record["finished_at"])
                record["cleanup"] = {"removed": False, "kept": True,
                                     "paths": list(record.get("paths") or []),
                                     "reason": "protected_evidence_path_overlaps_scratch",
                                     "overlaps": overlaps}
                record["history"].append({
                    "at": now, "at_iso": _iso(now), "state": "finished",
                    "detail": "cleanup refused: protected evidence path overlaps scratch"})
                return copy.deepcopy(record)
            removed_paths, failures = [], []
            for raw in record.get("paths") or []:
                ok, reason = _remove_scratch_path(Path(raw), Path(scratch_root))
                if ok:
                    removed_paths.append(raw)
                else:
                    failures.append({"path": raw, "reason": reason})
            safe = not failures
            record["finished_at"] = record.get("finished_at") or now
            record["finished_at_iso"] = _iso(record["finished_at"])
            record["cleanup"] = {"removed": safe, "removed_paths": removed_paths,
                                 "failed": failures, "kept": not safe,
                                 "paths": list(record.get("paths") or []),
                                 "at": now, "at_iso": _iso(now)}
            if safe:
                record["state"] = "archived"
                record["archived_at"] = now
                record["archived_at_iso"] = _iso(now)
                record["needs_review"] = False
                detail_state = "archived"
            else:
                record["state"] = "finished"
                record["needs_review"] = True
                detail_state = "finished"
            record["history"].append({
                "at": now, "at_iso": _iso(now), "state": detail_state,
                "detail": detail or ("success scratch removed" if safe
                                     else "success but scratch cleanup refused")})
            return copy.deepcopy(record)

    def restore_task(self, task_id: str) -> dict:
        """Unpin/unarchive a task record so an operator can inspect it again."""
        with self._mutate() as ledger:
            record = ledger["tasks"].get(task_id)
            if record is None:
                raise StorageError("TASK_NOT_FOUND:%s" % task_id)
            now = time.time()
            record["state"] = "finished"
            record["pinned"] = False
            record["needs_review"] = False
            record["restored_at"] = now
            record["restored_at_iso"] = _iso(now)
            record["updated_at"] = now
            record["updated_at_iso"] = _iso(now)
            record["history"].append({"at": now, "at_iso": _iso(now),
                                      "state": "finished",
                                      "detail": "restore --task"})
            return copy.deepcopy(record)

    # -- leases ------------------------------------------------------------
    def acquire_lease(self, name: str, *, holder: str | None = None,
                      ttl_seconds: float = 3600.0, task_id: str | None = None,
                      pid: int | None = None,
                      pid_start: str | None = None) -> dict:
        if not isinstance(name, str) or not name.strip():
            raise ValueError("lease name must be a non-empty string")
        holder = holder or ("pid-%d-%s" % (os.getpid(), secrets.token_hex(3)))
        actual_pid = os.getpid() if pid is None else int(pid)
        token = process_start_token(actual_pid) if pid_start is None else str(pid_start)
        with FileLock(self.lock_path):
            document = self._read_ledger()
            now = time.time()
            changed = False
            for lease in document["leases"].values():
                if lease.get("name") != name or lease.get("state") != "active":
                    continue
                if float(lease.get("expires_at", 0)) <= now:
                    lease["state"] = "expired"
                    lease["needs_review"] = True
                    lease["expired_at"] = now
                    lease["expired_at_iso"] = _iso(now)
                    lease["history"].append({"at": now, "at_iso": _iso(now),
                                             "state": "expired",
                                             "detail": "ttl elapsed; review, do not kill"})
                    changed = True
                    continue
                if changed:
                    self._write_ledger(document)
                raise LeaseHeld(name, lease.get("holder"))
            lease_id = "lease-" + secrets.token_hex(8)
            lease = {
                "lease_id": lease_id, "name": name, "holder": holder,
                "state": "active", "task_id": task_id,
                "pid": actual_pid, "pid_start": token,
                "worktree": str(self.roots.worktree_root.resolve()),
                "acquired_at": now, "acquired_at_iso": _iso(now),
                "expires_at": now + max(0.0, float(ttl_seconds)),
                "expires_at_iso": _iso(now + max(0.0, float(ttl_seconds))),
                "needs_review": False, "released_at": None,
                "history": [{"at": now, "at_iso": _iso(now), "state": "active",
                             "detail": "acquired"}],
            }
            document["leases"][lease_id] = lease
            self._write_ledger(document)
            return copy.deepcopy(lease)

    def release_lease(self, *, lease_id: str | None = None, name: str | None = None,
                      holder: str | None = None) -> dict:
        with self._mutate() as document:
            matches = [lease for lease in document["leases"].values()
                       if lease.get("state") == "active"
                       and (lease_id is None or lease.get("lease_id") == lease_id)
                       and (name is None or lease.get("name") == name)
                       and (holder is None or lease.get("holder") == holder)]
            if not matches:
                raise StorageError("LEASE_NOT_FOUND")
            lease = matches[0]
            now = time.time()
            lease["state"] = "finished"
            lease["released_at"] = now
            lease["released_at_iso"] = _iso(now)
            lease["history"].append({"at": now, "at_iso": _iso(now),
                                     "state": "finished", "detail": "released"})
            return copy.deepcopy(lease)

    def reap_expired_leases(self, now: float | None = None) -> list[dict]:
        """Mark elapsed leases expired + needs_review. Never terminates a process."""
        now = time.time() if now is None else float(now)
        with self._mutate() as document:
            expired = []
            for lease in document["leases"].values():
                if lease.get("state") != "active":
                    continue
                if float(lease.get("expires_at", 0)) <= now:
                    lease["state"] = "expired"
                    lease["needs_review"] = True
                    lease["expired_at"] = now
                    lease["expired_at_iso"] = _iso(now)
                    lease["history"].append({"at": now, "at_iso": _iso(now),
                                             "state": "expired",
                                             "detail": "ttl elapsed; review, do not kill"})
                    expired.append(copy.deepcopy(lease))
            return expired

    # -- build cache -------------------------------------------------------
    def cache_lookup(self, identity: str) -> dict | None:
        with FileLock(self.lock_path):
            document = self._read_ledger()
            entry = document["build_cache"].get(identity)
            return copy.deepcopy(entry) if entry is not None else None

    def cache_store(self, identity: str, artifact_path: Path, *,
                    filename: str | None = None,
                    manifest_sha256: str | None = None,
                    manifest: dict | None = None) -> dict:
        path = Path(artifact_path)
        filename = filename or path.name
        if (not isinstance(filename, str) or not filename
                or Path(filename).name != filename or "/" in filename
                or "\\" in filename or filename in (".", "..")):
            raise ValueError("cache artifact filename must be one local name")
        digest = self.cas.put_file(path)
        if manifest_sha256 is None and manifest is not None:
            manifest_sha256 = hashlib.sha256(json.dumps(
                manifest, sort_keys=True, separators=(",", ":"),
                ensure_ascii=False).encode("utf-8")).hexdigest()
        now = time.time()
        entry = {
            "schema": BUILD_CACHE_SCHEMA, "identity": identity,
            "sha256": digest, "filename": filename, "size": path.stat().st_size,
            "manifest_sha256": manifest_sha256,
            "stored_at": now, "stored_at_iso": _iso(now),
        }
        with self._mutate() as document:
            document["build_cache"][identity] = entry
        return copy.deepcopy(entry)

    def cache_invalidate(self, identity: str, *, reason: str = "") -> dict | None:
        with self._mutate() as document:
            entry = document["build_cache"].pop(identity, None)
            if entry is None:
                return None
            document.setdefault("invalidations", []).append({
                "identity": identity, "reason": reason, "at": _iso(),
                "sha256": entry.get("sha256"), "filename": entry.get("filename"),
            })
            return copy.deepcopy(entry)

    # -- status / verify / gc ---------------------------------------------
    def status(self) -> dict:
        with FileLock(self.lock_path):
            document = self._read_ledger()
        now = time.time()
        tasks = []
        for task_id, record in sorted(document["tasks"].items()):
            tasks.append({
                "task_id": task_id, "kind": record.get("kind"),
                "state": record.get("state"), "pinned": bool(record.get("pinned")),
                "regenerable": bool(record.get("regenerable")),
                "unique_evidence": bool(record.get("unique_evidence")),
                "needs_review": bool(record.get("needs_review")),
                "paths": list(record.get("paths") or []),
                "pid": record.get("pid"),
                "pid_alive": pid_alive(record.get("pid"), record.get("pid_start")),
                "worktree": record.get("worktree"),
                "finished_at": record.get("finished_at"),
                "cleanup": record.get("cleanup"),
            })
        leases = []
        for lease_id, lease in sorted(document["leases"].items()):
            leases.append({
                "lease_id": lease_id, "name": lease.get("name"),
                "holder": lease.get("holder"), "state": lease.get("state"),
                "task_id": lease.get("task_id"),
                "expired": (lease.get("state") == "active"
                            and float(lease.get("expires_at", 0)) <= now),
                "expires_at": lease.get("expires_at"),
                "needs_review": bool(lease.get("needs_review")),
                "pid_alive": pid_alive(lease.get("pid"), lease.get("pid_start")),
            })
        return {
            "schema": SCHEMA,
            "owner": document.get("owner"),
            "git_common_root": str(self.roots.common_root),
            "worktree": str(self.roots.worktree_root),
            "storage_root": str(self.storage_root),
            "ledger_path": str(self.ledger_path),
            "revision": document.get("revision"),
            "tasks": tasks, "leases": leases,
            "build_cache_entries": sorted(document["build_cache"]),
            "now": now,
        }

    def verify(self) -> dict:
        """Verify ledger integrity and every CAS object referenced by the cache.

        Corrupt objects are quarantined (never returned); missing objects are
        reported by exact digest and can be restored from a trusted copy.
        """
        with FileLock(self.lock_path):
            document = self._read_ledger()
        problems = []
        for task_id, record in document["tasks"].items():
            if record.get("state") not in VALID_STATES:
                problems.append("TASK_STATE_INVALID:%s:%s" % (task_id, record.get("state")))
            if not _TASK_ID.match(str(record.get("id") or "")):
                problems.append("TASK_ID_INVALID:%s" % task_id)
            if record.get("id") != task_id:
                problems.append("TASK_ID_MISMATCH:%s" % task_id)
        for lease_id, lease in document["leases"].items():
            if lease.get("state") not in VALID_STATES:
                problems.append("LEASE_STATE_INVALID:%s:%s" % (lease_id, lease.get("state")))
            if lease.get("lease_id") != lease_id:
                problems.append("LEASE_ID_MISMATCH:%s" % lease_id)
        cas_report = self.cas.verify_all(quarantine=True)
        cache_problems, missing_cached = [], []
        for identity, entry in document["build_cache"].items():
            digest = entry.get("sha256")
            if not isinstance(digest, str) or not _SHA256.fullmatch(digest):
                cache_problems.append("CACHE_DIGEST_INVALID:%s" % identity)
                continue
            if not self.cas.object_path(digest).is_file():
                missing_cached.append({"identity": identity, "sha256": digest})
            elif not self.cas.is_valid(digest):
                cache_problems.append("CACHE_OBJECT_CORRUPT:%s:%s" % (identity, digest))
        ok = (not problems and not cache_problems and not missing_cached
              and cas_report["ok"])
        return {"ok": ok, "schema": SCHEMA, "storage_root": str(self.storage_root),
                "ledger_revision": document.get("revision"),
                "tasks": len(document["tasks"]), "leases": len(document["leases"]),
                "build_cache": len(document["build_cache"]),
                "problems": problems, "cache_problems": cache_problems,
                "cache_missing": missing_cached, "cas": cas_report}

    def _plan_from_ledger(self, document: dict, *, now: float,
                          grace_seconds: float) -> dict:
        tasks = document["tasks"]
        leases = document["leases"]
        active_lease_tasks: dict[str, list[str]] = {}
        review_lease_tasks: dict[str, list[str]] = {}
        for lease in leases.values():
            task_id = lease.get("task_id")
            if not task_id:
                continue
            if lease.get("state") == "active":
                if float(lease.get("expires_at", 0)) > now:
                    active_lease_tasks.setdefault(task_id, []).append(lease.get("lease_id"))
                else:
                    review_lease_tasks.setdefault(task_id, []).append(lease.get("lease_id"))
            elif lease.get("state") == "expired" or lease.get("needs_review"):
                review_lease_tasks.setdefault(task_id, []).append(lease.get("lease_id"))
        referenced_by: dict[str, list[str]] = {}
        for other_id, other in tasks.items():
            for reference in other.get("references") or []:
                referenced_by.setdefault(str(reference), []).append(other_id)
        protect_paths = [(task_id, Path(path)) for task_id, task in tasks.items()
                         for path in (task.get("protect_paths") or [])]
        entries = []
        for task_id, record in sorted(tasks.items()):
            paths = list(record.get("paths") or [])
            if not paths:
                continue
            base_reasons = []
            if record.get("pinned") or record.get("state") == "pinned":
                base_reasons.append("pinned")
            if record.get("state") != "finished":
                base_reasons.append("state:%s" % record.get("state"))
            if not record.get("regenerable"):
                base_reasons.append("not_regenerable")
            if record.get("unique_evidence"):
                base_reasons.append("unique_evidence")
            if task_id in referenced_by:
                base_reasons.append("referenced_by:%s" % ",".join(sorted(referenced_by[task_id])))
            if task_id in active_lease_tasks:
                base_reasons.append("active_lease:%s" % ",".join(sorted(active_lease_tasks[task_id])))
            if task_id in review_lease_tasks:
                base_reasons.append("lease_needs_review:%s"
                                    % ",".join(sorted(review_lease_tasks[task_id])))
            if record.get("needs_review"):
                base_reasons.append("needs_review")
            scratch_root = record.get("scratch_root")
            root = None
            if not scratch_root:
                base_reasons.append("no_scratch_root")
            else:
                try:
                    root = Path(scratch_root).resolve()
                except OSError:
                    root = None
                if root is None or not _scratch_root_allowed(
                        root, Path(record.get("worktree") or self.roots.worktree_root)):
                    base_reasons.append("scratch_root_not_allowed")
            finished_at = record.get("finished_at")
            if finished_at is None:
                base_reasons.append("no_finished_at")
                age = None
            else:
                age = now - float(finished_at)
                if age < grace_seconds:
                    base_reasons.append("within_grace:%.1fs_remaining"
                                        % (grace_seconds - age))
            if pid_alive(record.get("pid"), record.get("pid_start")):
                base_reasons.append("process_alive:pid=%s" % record.get("pid"))
            for raw in paths:
                path = Path(raw)
                reasons = list(base_reasons)
                if root is not None:
                    try:
                        resolved = path.resolve() if os.path.lexists(path) else path
                    except OSError:
                        resolved = path
                    if not (resolved == root or root in resolved.parents):
                        reasons.append("path_outside_scratch_root")
                for other_id, protected in protect_paths:
                    if _paths_overlap(path, protected):
                        reasons.append("protected_path:%s" % other_id)
                        break
                exists = os.path.lexists(str(path))
                size = _path_size(path) if exists else 0
                if not exists:
                    reasons.append("absent")
                elif not reasons:
                    # Only pay for the occupancy probe when everything else allows removal.
                    if path_in_use(path):
                        reasons.append("file_in_use")
                eligible = bool(exists and not reasons)
                entries.append({
                    "task_id": task_id, "kind": record.get("kind"),
                    "state": record.get("state"), "path": str(path),
                    "exists": exists, "size_bytes": size, "eligible": eligible,
                    "reasons": reasons,
                    "reason": ("finished regenerable successful scratch older than "
                               "the grace period" if eligible else
                               ("absent: nothing to reclaim" if reasons == ["absent"]
                                else "; ".join(reasons))),
                    "age_seconds": age,
                })
        eligible = [row for row in entries if row["eligible"]]
        protected = [row for row in entries if not row["eligible"]]
        return {
            "schema": PLAN_SCHEMA, "generated_at": _iso(), "now": now,
            "grace_seconds": grace_seconds, "dry_run": True,
            "storage_root": str(self.storage_root),
            "eligible": eligible, "protected": protected, "entries": entries,
            "eligible_count": len(eligible),
            "eligible_bytes": sum(row["size_bytes"] for row in eligible),
        }

    def plan(self, *, grace_seconds: float = DEFAULT_GRACE_SECONDS,
             now: float | None = None) -> dict:
        now = time.time() if now is None else float(now)
        with FileLock(self.lock_path):
            document = self._read_ledger()
        return self._plan_from_ledger(document, now=now, grace_seconds=float(grace_seconds))

    def gc(self, *, apply: bool = False,
           grace_seconds: float = DEFAULT_GRACE_SECONDS,
           now: float | None = None) -> dict:
        now = time.time() if now is None else float(now)
        if not apply:
            return self.plan(grace_seconds=grace_seconds, now=now)
        with self._mutate() as document:
            plan = self._plan_from_ledger(document, now=now,
                                          grace_seconds=float(grace_seconds))
            deleted, failures, touched = [], [], set()
            for entry in plan["eligible"]:
                task_id = entry["task_id"]
                record = document["tasks"][task_id]
                ok, reason = _remove_scratch_path(Path(entry["path"]),
                                                  Path(record["scratch_root"]))
                if ok:
                    deleted.append({"task_id": task_id, "path": entry["path"],
                                    "size_bytes": entry["size_bytes"]})
                    touched.add(task_id)
                else:
                    failures.append({"task_id": task_id, "path": entry["path"],
                                     "reason": reason})
                    record["needs_review"] = True
                    record["gc_refusal"] = {"at": _iso(now), "path": entry["path"],
                                            "reason": reason}
            for task_id in touched:
                record = document["tasks"][task_id]
                remaining = [raw for raw in record.get("paths") or []
                             if os.path.lexists(str(raw))]
                prior = record.get("cleanup") or {}
                record["cleanup"] = dict(prior)
                record["cleanup"]["gc_removed_paths"] = [
                    row["path"] for row in deleted if row["task_id"] == task_id]
                record["cleanup"]["gc_at"] = now
                record["cleanup"]["gc_at_iso"] = _iso(now)
                if not remaining:
                    record["state"] = "archived"
                    record["archived_at"] = now
                    record["archived_at_iso"] = _iso(now)
                    record["needs_review"] = False
                    record["updated_at"] = now
                    record["updated_at_iso"] = _iso(now)
                    record["history"].append({"at": now, "at_iso": _iso(now),
                                              "state": "archived",
                                              "detail": "gc removed finished scratch"})
                else:
                    record["needs_review"] = True
                    record["updated_at"] = now
                    record["updated_at_iso"] = _iso(now)
            result = dict(plan)
            result["dry_run"] = False
            result["deleted"] = deleted
            result["delete_failures"] = failures
            result["deleted_count"] = len(deleted)
            result["deleted_bytes"] = sum(row["size_bytes"] for row in deleted)
            return result


# ------------------------------------------------------------------------ CLI
def _print_human(command: str, result: dict) -> None:
    if command == "status":
        print("AI-WORK-LAB storage owner: %s" % result.get("git_common_root"))
        print("worktree: %s" % result.get("worktree"))
        print("ledger: %s (revision %s)" % (result.get("ledger_path"), result.get("revision")))
        for task in result.get("tasks", []):
            print("TASK %s state=%s pid_alive=%s pinned=%s unique=%s needs_review=%s"
                  % (task["task_id"], task["state"], task["pid_alive"],
                     task["pinned"], task["unique_evidence"], task["needs_review"]))
            for path in task["paths"]:
                print("  path %s" % path)
        for lease in result.get("leases", []):
            print("LEASE %s %s holder=%s state=%s expired=%s needs_review=%s"
                  % (lease["lease_id"], lease["name"], lease["holder"],
                     lease["state"], lease["expired"], lease["needs_review"]))
        print("build cache entries: %d" % len(result.get("build_cache_entries", [])))
    elif command in ("plan", "gc"):
        print("MODE %s" % ("APPLY" if not result.get("dry_run", True) else "DRY-RUN"))
        print("storage: %s" % result.get("storage_root"))
        for entry in result.get("entries", []):
            print("%s %s  task=%s  size=%d  reason=%s"
                  % ("DELETE" if entry["eligible"] else "PROTECT",
                     entry["path"], entry["task_id"], entry["size_bytes"],
                     entry["reason"]))
        if command == "gc" and not result.get("dry_run", True):
            print("deleted=%d failures=%d bytes=%d"
                  % (result.get("deleted_count", 0), len(result.get("delete_failures", [])),
                     result.get("deleted_bytes", 0)))
    elif command == "verify":
        print("OK=%s tasks=%s leases=%s cache=%s cas_checked=%s cas_valid=%s quarantined=%s"
              % (result.get("ok"), result.get("tasks"), result.get("leases"),
                 result.get("build_cache"), result.get("cas", {}).get("checked"),
                 result.get("cas", {}).get("valid"),
                 len(result.get("cas", {}).get("quarantined", []))))
        for problem in (result.get("problems", []) + result.get("cache_problems", [])):
            print("PROBLEM %s" % problem)
        for row in result.get("cache_missing", []):
            print("MISSING %s %s" % (row["identity"], row["sha256"]))
        for row in result.get("cas", {}).get("corrupt", []):
            print("CORRUPT %s %s" % (row.get("digest"), row.get("quarantine_path")))
    elif command == "restore":
        print("RESTORED %s" % json.dumps(result, ensure_ascii=False))
    elif command == "reap-leases":
        for lease in result.get("expired", []):
            print("EXPIRED %s %s holder=%s needs_review=%s"
                  % (lease["lease_id"], lease["name"], lease["holder"],
                     lease.get("needs_review")))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--worktree", default=None,
                        help="worktree whose Git common root owns storage (default: cwd)")
    parser.add_argument("--json", action="store_true", help="machine-readable output")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("status")
    plan_parser = sub.add_parser("plan", help="dry-run list of exact paths and reasons")
    plan_parser.add_argument("--grace-seconds", type=float, default=DEFAULT_GRACE_SECONDS)
    plan_parser.add_argument("--now", type=float, default=None)
    gc_parser = sub.add_parser("gc", help="dry-run unless --apply")
    gc_parser.add_argument("--apply", action="store_true")
    gc_parser.add_argument("--grace-seconds", type=float, default=DEFAULT_GRACE_SECONDS)
    gc_parser.add_argument("--now", type=float, default=None)
    sub.add_parser("verify")
    restore_parser = sub.add_parser("restore")
    restore_parser.add_argument("--task", default=None)
    restore_parser.add_argument("--object", dest="digest", default=None)
    restore_parser.add_argument("--from", dest="source", default=None)
    sub.add_parser("reap-leases", help="mark elapsed leases expired; never kills")
    args = parser.parse_args(argv)
    try:
        storage = ProjectStorage.open(Path(args.worktree) if args.worktree else None)
    except StorageError as error:
        print("REFUSED: %s" % error, file=sys.stderr)
        return 2
    try:
        if args.command == "status":
            result = storage.status()
            code = 0
        elif args.command == "plan":
            result = storage.plan(grace_seconds=args.grace_seconds, now=args.now)
            code = 0
        elif args.command == "gc":
            result = storage.gc(apply=args.apply, grace_seconds=args.grace_seconds,
                                now=args.now)
            code = 0
        elif args.command == "verify":
            result = storage.verify()
            code = 0 if result["ok"] else 1
        elif args.command == "reap-leases":
            result = {"expired": storage.reap_expired_leases()}
            code = 0
        elif args.command == "restore":
            if args.task:
                result = {"task": storage.restore_task(args.task)}
            elif args.digest and args.source:
                result = {"object": storage.cas.restore_object(args.digest, Path(args.source))}
            else:
                print("REFUSED: restore requires --task ID or --object DIGEST --from FILE",
                      file=sys.stderr)
                return 2
            code = 0
        else:  # pragma: no cover - argparse enforces required subcommand
            return 2
    except StorageError as error:
        print("REFUSED: %s" % error, file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True))
    else:
        _print_human(args.command, result)
    return code


if __name__ == "__main__":
    sys.exit(main())
