# SPDX-License-Identifier: MIT
"""Which copy of this code is running: the installed package, or a source checkout.

WHY THIS EXISTS. ``python -m backend`` puts the current working directory at
the front of ``sys.path``, and ``backend/app.py`` inserts its own package root
and ``domains/design`` in front of that. So starting the installed service
from inside a source checkout loads the SOURCE: the process starts, the port
binds, the routes answer -- and the bundle it serves is the checkout's, not the
wheel's. Measured on this machine: from the checkout the service reported
``bundleOrigin: source``; from any other directory it reported
``packaged``.

A quiet downgrade is the worst shape for that fact. An installed user has one
way to tell, and it is not "the server came up". So the entry point states the
answer, and the verification harness can demand it.

WHAT IS DECIDED, AND BY WHAT. The question is not "is there a .git somewhere"
but "did THIS module come out of a directory tree that is a source checkout or
out of an installed one". Two independent facts answer it, and both are
reported so a reader can check them:

* ``package_root`` -- the directory the ``backend`` package was imported from.
  In an installed tree it holds the wheel's ``*.dist-info``; in a checkout it
  holds the modules git tracks.
* ``git_tracked`` -- whether git tracks the package root's own files. This is
  the fact that separates the two trees, and it is asked of git rather than
  guessed from the directory layout: an isolated install is usually built
  INSIDE the checkout, so "is there a .git above me" answers "yes" for the
  install as well and would call the wheel a checkout.

The verdict is ``packaged`` only when the tree carries installation metadata
and git does not track its files. ``source`` when git does track them.
Anything else is ``unknown`` rather than a guess: a tree that is neither is not
something this module can read a name for, and calling it "packaged" would be
the very silence this module exists to remove.

This module reads the filesystem only. It never imports the package it is
judging and never changes how the process was started.
"""
from __future__ import annotations

import os
import subprocess
from pathlib import Path

#: The names this module answers with.
PACKAGED = "packaged"
SOURCE = "source"
UNKNOWN = "unknown"

#: Markers of a source checkout, relative to the package root.
_CHECKOUT_MARKERS = (".git", "pyproject.toml")
#: Markers of an installed tree: the wheel's own metadata directory.
_INSTALL_MARKERS = (".dist-info", ".egg-info", ".egg-link")


def _package_root() -> Path:
    """The directory the ``backend`` package was imported from."""
    return Path(__file__).resolve().parents[2]


def _ancestors(start: Path):
    """Every directory from ``start`` up to the filesystem root."""
    current = start
    while True:
        yield current
        if current.parent == current:
            return
        current = current.parent


def _has_git_marker(package_root: Path) -> bool:
    """Is the package root itself TRACKED by a git repository?

    The obvious test -- "is there a .git at or above this directory" -- is
    wrong in the case that matters most. An isolated install is very often
    built INSIDE the checkout (``.project-local/build/<run>/isolated``), so it
    has a ``.git`` several directories up and the ancestor test calls the
    install a source checkout. Measured: the install of this repository's own
    wheel reports package_root inside the checkout, and the ancestor test
    answered "source" for it.

    The question that separates the two is not where the directory sits but
    whether git TRACKS its contents. An installed tree is not tracked (it is
    git-ignored, or it is not in a repository at all); a checkout's own
    modules are. So this asks git directly.
    """
    probe = package_root / "__init__.py"
    if not probe.is_file():
        probe = package_root
    try:
        completed = subprocess.run(
            ["git", "ls-files", "--error-unmatch", "--", str(probe)],
            cwd=str(package_root), capture_output=True, text=True,
            encoding="utf-8", errors="replace", timeout=30)
    except (OSError, subprocess.SubprocessError):
        return False
    return completed.returncode == 0


def _install_metadata(package_root: Path) -> str | None:
    """The installation metadata directory at the package root, if there is one."""
    for directory in _ancestors(package_root):
        try:
            entries = sorted(entry.name for entry in directory.iterdir())
        except OSError:
            continue
        for name in entries:
            for marker in _INSTALL_MARKERS:
                if name.endswith(marker):
                    return name
    return None


def observe() -> dict:
    """The observed facts and the verdict they add up to."""
    package_root = _package_root()
    tracked = _has_git_marker(package_root)
    install_metadata = _install_metadata(package_root)
    if tracked:
        verdict = SOURCE
    elif install_metadata:
        verdict = PACKAGED
    else:
        verdict = UNKNOWN
    return {
        "runtime_origin": verdict,
        "package_root": str(package_root),
        "git_tracked": tracked,
        "install_metadata": install_metadata,
        "cwd": str(Path.cwd()),
        "cwd_is_package_root": str(Path.cwd()) == str(package_root),
        "executable": os.path.abspath(os.sys.executable),
        "basis": (
            "git tracks this package root's own files, so this is a source checkout"
            if tracked else
            "the package root carries installation metadata (%s) and git does not track "
            "its files, so this is an installed tree" % install_metadata
            if install_metadata else
            "the package root carries neither installation metadata nor tracked files, "
            "so this module cannot name the tree and says so"
        ),
    }


def is_installed() -> bool:
    """True only for a tree this module can positively call installed."""
    return observe()["runtime_origin"] == PACKAGED


def bundle_origin() -> str:
    """Which copy of the workbench bundle this process would serve.

    ``packaged`` when the bundle came out of the installed package, ``source``
    when it is the checkout's own build, and ``unknown`` when it cannot be
    read at all. This is the fact the health route already reports; it is
    exposed here so the entry point can state both facts together.
    """
    try:
        from design_lab import workbench
    except Exception:  # noqa: BLE001 - an unreadable bundle is a fact, not a crash
        return UNKNOWN
    try:
        return workbench.bundle_origin()
    except Exception:  # noqa: BLE001
        return UNKNOWN
