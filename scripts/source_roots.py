# SPDX-License-Identifier: MIT
"""Compatibility results for retired source repositories.

AIWORKLAB does not resolve or open retired roots. Consumers of the historical
interfaces get a named absence while those interfaces are removed.
"""
from __future__ import annotations

import os
import pathlib

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]

#: The three roots a consumer may need, in the order the cut statement names them.
ROOT_NAMES = ("work", "design", "archive")

#: Environment variable that overrides each root. One name per root, so a reviewer can
#: set exactly the three values and nothing else.
ENVIRONMENT = {
    "work": "AWL_SOURCE_ROOT_WORK",
    "design": "AWL_SOURCE_ROOT_DESIGN",
    "archive": "AWL_SOURCE_ROOT_ARCHIVE",
}

#: Default placeholders. The resolver never searches sibling repositories.
DEFAULTS = {name: pathlib.Path(__file__).resolve() / name for name in ROOT_NAMES}

#: What a probe records for a root this machine cannot read. A sentinel rather than an
#: empty string, because "" is a value a real code path can produce and would then be
#: indistinguishable from "the repository exists and has no HEAD".
SOURCE_ROOT_ABSENT = "<source-root-absent>"


def resolve(name: str) -> pathlib.Path:
    """Return an unavailable path below this module file.

    A regular file cannot contain a directory. Legacy environment variables
    are deliberately ignored, even if they name a valid external directory.
    """
    return DEFAULTS[name]


def work_root() -> pathlib.Path:
    """The read-only WORK-LAB checkout (migration lineage only; never a write target)."""
    return resolve("work")


def design_root() -> pathlib.Path:
    """The read-only DESIGN-LAB checkout (migration lineage only; never a write target)."""
    return resolve("design")


def archive_root() -> pathlib.Path:
    """The read-only unified archive (INTEGRATION_POLICY §5); this repository never cleans it."""
    return resolve("archive")


def absent_roots() -> list[dict]:
    """Report that each retired root is unavailable without probing it."""
    return [
        {"name": name, "root": str(resolve(name)), "override": ENVIRONMENT[name],
         "default": str(DEFAULTS[name]), "reason": "historical source access retired"}
        for name in ROOT_NAMES
    ]


def sample_absent_root() -> pathlib.Path:
    """A path that cannot exist while this checkout does -- the probe's stand-in for a deleted source.

    Derived from the resolver's own defaults rather than spelled out: the first version of
    the closure probe hard-coded a drive letter, so it could only ever ask about one
    machine, and a probe that cannot be pointed elsewhere proves nothing about the switch.
    """
    return DEFAULTS["work"].parent / ("awl-gone-%d-WORK-LAB" % os.getpid())
