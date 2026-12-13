# SPDX-License-Identifier: MIT
"""Narrow Windows installation-root discovery. Explicit adapter settings take precedence."""
import os
from pathlib import Path
import re
import sys

def _roots(environ):
    unique = set()
    for name in ("ProgramW6432", "ProgramFiles"):
        value = environ.get(name)
        path = Path(value) if value else None
        if path is not None and path.is_absolute() and path not in unique:
            unique.add(path)
            yield path

def _version(directory):
    return tuple(map(int,re.findall(r"\d+",directory.name))), directory.name.casefold()

def blender_windows(environ):
    for root in _roots(environ):
        vendor=root/"Blender Foundation"
        if vendor.is_dir():
            for install in sorted(vendor.glob("Blender*"), key=_version, reverse=True):
                binary=install/"blender.exe"
                if binary.is_file():
                    return str(binary)
    return None

def inkscape_windows(environ):
    for root in _roots(environ):
        # The console wrapper preserves CLI stdout for the actual version probe.
        binary=root/"Inkscape"/"bin"/"inkscape.com"
        if binary.is_file():
            return binary
    return None

def freecad_python(environ=None, *, windows=None):
    environ=os.environ if environ is None else environ
    windows=sys.platform=="win32" if windows is None else windows
    py=environ.get("AWL_FREECAD_PYTHON"); lib=environ.get("AWL_FREECAD_MODULE_DIR")
    if not windows:
        pairs=[(Path(py or "/usr/bin/python3"), Path(lib or "/usr/lib/freecad-python3/lib"))]
        module="FreeCAD.so"
    elif py is not None or lib is not None:
        if not py or not lib:
            return None
        pairs=[(Path(py),Path(lib))]
        module="FreeCAD.pyd"
    else:
        pairs=[(d/"bin"/"python.exe",d/"bin") for root in _roots(environ) if root.is_dir()
               for d in sorted(root.glob("FreeCAD*"), key=_version, reverse=True)]
        module="FreeCAD.pyd"
    return next(((exe, mod) for exe, mod in pairs
                 if exe.is_absolute() and mod.is_absolute() and exe.is_file() and (mod/module).is_file()
                 and (not windows or (mod/"Part.pyd").is_file())),None)
