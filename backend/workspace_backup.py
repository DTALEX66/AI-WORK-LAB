# SPDX-License-Identifier: MIT
"""User-invoked, stopped-workbench recovery for the unified workspace."""
from __future__ import annotations

import argparse
from contextlib import closing, contextmanager
import hashlib
import json
import os
from pathlib import Path, PureWindowsPath
import shutil
import sqlite3
import stat
import sys

from backend.workspace import MARKER, guard

_MANIFEST = "backup-manifest.json"
_PAYLOAD = "workspace"
_LOCAL = ".project-local"
_SCHEMA = "ai-work-lab/offline-workspace/v1"
_RUNTIME = f"{_LOCAL}/ai-work-lab"
_STORES = {
    f"{_RUNTIME}/unified.sqlite3",
    f"{_RUNTIME}/work-store.sqlite3",
    f"{_LOCAL}/task-runtime/service/state.db",
}
_SIDECARS = ("-wal", "-shm", "-journal")


class Refused(ValueError):
    """A recovery command did not produce a verified result."""


def _kind(path: Path) -> str:
    try:
        meta = path.lstat()
    except FileNotFoundError:
        return "missing"
    if (stat.S_ISLNK(meta.st_mode)
            or getattr(meta, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT):
        raise Refused(f"Links and junctions are not supported: {path.name}")
    if stat.S_ISDIR(meta.st_mode):
        return "dir"
    if stat.S_ISREG(meta.st_mode) and meta.st_nlink == 1:
        return "file"
    raise Refused(f"Unsupported file type or hardlink: {path.name}")


def _argument(value: str) -> Path:
    if value.startswith(("//", "\\\\")):
        raise Refused("Use a local path, not a network share")
    path = Path(os.path.abspath(Path(value).expanduser()))
    for part in [*reversed(path.parents), path]:
        _kind(part)
    return path


def _relative(name: str) -> None:
    # Check raw components before any path library can normalize them.
    if any(not piece or piece in {".", ".."} or piece.endswith((".", " "))
           or PureWindowsPath(piece).is_reserved()
           or any(ord(c) < 32 or c in '\\:<>|"?*' for c in piece)
           for piece in name.split("/")):
        raise Refused("A workspace name is not portable")


def _files(root: Path, *, exact: bool = False) -> dict[str, Path]:
    if _kind(root) != "dir" or _kind(root / MARKER) != "file" or _kind(root / _LOCAL) != "dir":
        raise Refused("Workspace marker or runtime directory is missing")
    if exact and {p.name for p in root.iterdir()} != {MARKER, _LOCAL}:
        raise Refused("Backup contains unexpected workspace entries")
    files = {MARKER: root / MARKER}
    seen = {MARKER.casefold()}

    def walk(path):
        for item in sorted(path.iterdir()):
            name = item.relative_to(root).as_posix()
            _relative(name)
            if name.casefold() in seen:
                raise Refused("Names collide on case-insensitive filesystems")
            seen.add(name.casefold())
            kind = _kind(item)
            if kind == "dir":
                walk(item)
            elif kind == "file":
                if name.endswith(_SIDECARS):
                    raise Refused("SQLite sidecars are present. Close all workspace writers first")
                files[name] = item
            else:
                raise Refused("Workspace changed during inspection")

    walk(root / _LOCAL)
    if not _STORES <= files.keys():
        raise Refused("Unified workspace stores are missing; open the workbench once before backup")
    return files


def _read(path: Path, target: Path | None = None) -> dict:
    if _kind(path) != "file":
        raise Refused("A listed file is missing")
    h = hashlib.sha256()
    size = 0
    output = target.open("xb") if target is not None else None
    try:
        with path.open("rb") as source:
            while chunk := source.read(1024 * 1024):
                size += len(chunk)
                h.update(chunk)
                if output is not None:
                    output.write(chunk)
    finally:
        if output is not None:
            output.close()
    return {"bytes": size, "sha256": h.hexdigest()}


def _index(files: dict[str, Path], target: Path | None = None) -> dict:
    entries = {}
    for name, path in sorted(files.items()):
        out = target.joinpath(*name.split("/")) if target is not None else None
        if out is not None:
            out.parent.mkdir(exist_ok=True, parents=True)
        entries[name] = _read(path, out)
    return entries


def _databases(files: dict[str, Path]) -> None:
    for name in sorted(_STORES):
        # No recovery or sidecar writes here. Sidecars are separately refused.
        with closing(sqlite3.connect(files[name].as_uri() + "?mode=ro&immutable=1", uri=True)) as db:
            if db.execute("PRAGMA quick_check").fetchall() != [("ok",)]:
                raise Refused(f"SQLite consistency check failed: {Path(name).name}")


@contextmanager
def _new_directory(path: Path):
    # Reserve rather than replace: even an existing empty directory is off limits.
    path.mkdir(mode=0o700)
    try:
        yield
    except BaseException:
        shutil.rmtree(path)
        raise


def _manifest(data: dict) -> dict:
    return {"schema": _SCHEMA, "files": data}


def _verify(backup: Path) -> tuple[dict, dict[str, Path]]:
    if _kind(backup) != "dir" or {p.name for p in backup.iterdir()} != {_PAYLOAD, _MANIFEST}:
        raise Refused("Backup directory is incomplete or has unexpected entries")
    marker = backup / _MANIFEST
    if _kind(marker) != "file":
        raise Refused("Backup manifest is missing")
    files = _files(backup / _PAYLOAD, exact=True)
    with marker.open(encoding="utf-8") as stream:
        manifest = json.load(stream)
    index = _index(files)
    if manifest != _manifest(index):
        raise Refused("Backup file list, lengths or checksums do not match the manifest")
    _databases(files)
    return index, files


def _disjoint(left: Path, right: Path) -> None:
    if left.is_relative_to(right) or right.is_relative_to(left):
        raise Refused("Workspace and backup must be separate directories")


def _create(source: Path, backup: Path) -> dict:
    verdict = guard(source, Path(__file__).resolve().parents[1])
    if verdict:
        raise Refused(verdict["detail"])
    project = source / ".project"
    custom_paths = _kind(project) == "dir" and _kind(project / "paths.json") != "missing"
    if custom_paths or "PROJECT_LOCAL_ROOT" in os.environ:
        raise Refused("This backup version only supports the default runtime location")
    _disjoint(source, backup)
    files = _files(source)
    with _new_directory(backup):
        index = _index(files, backup / _PAYLOAD)
        if _index(_files(source)) != index:
            raise Refused("Workspace changed during backup. Close all writers and retry")
        copied = _files(backup / _PAYLOAD, exact=True)
        _databases(copied)
        if _index(copied) != index:
            raise Refused("Copied backup did not match the source")
        # The manifest is the completion marker, written only after readback.
        with (backup / _MANIFEST).open("x", encoding="utf-8") as stream:
            json.dump(_manifest(index), stream, ensure_ascii=False, indent=2)
            stream.write("\n")
    return index


def _restore(backup: Path, target: Path) -> dict:
    _disjoint(backup, target)
    index, files = _verify(backup)
    with _new_directory(target):
        # Do not mark a partially restored directory as a runnable workspace.
        data = {k: v for k, v in files.items() if k != MARKER}
        copied = _index(data, target)
        restored = {name: target.joinpath(*name.split("/")) for name in data}
        if _index(restored) != copied or copied != {k: index[k] for k in data}:
            raise Refused("Restored files do not match the backup")
        _databases(restored)
        # Read and verify the small workspace marker before publishing it.
        raw = files[MARKER].read_bytes()
        if {"bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest()} != index[MARKER]:
            raise Refused("Workspace marker changed during restore")
        with (target / MARKER).open("xb") as stream:
            stream.write(raw)
    return index


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(
        description="Back up/restore the local AI-WORK-LAB workbench. Close all workspace writers first.")
    commands = parser.add_subparsers(dest="action", required=True)
    for action, names in (("create", ("workspace", "backup")), ("verify", ("backup",)),
                          ("restore", ("backup", "new_workspace"))):
        command = commands.add_parser(action)
        for name in names:
            command.add_argument(name)
    args = parser.parse_args(argv)
    try:
        backup = _argument(args.backup)
        if args.action == "create":
            index = _create(_argument(args.workspace), backup)
        elif args.action == "verify":
            index, _ = _verify(backup)
        else:
            index = _restore(backup, _argument(args.new_workspace))
    except (OSError, ValueError, sqlite3.Error) as exc:
        print(json.dumps({"status": "REFUSED", "detail": str(exc)}))
        return 2
    print(json.dumps({"status": "VERIFIED", "operation": args.action,
                      "files": len(index), "sqlite": len(_STORES)}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
