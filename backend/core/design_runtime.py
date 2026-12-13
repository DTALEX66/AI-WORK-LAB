# SPDX-License-Identifier: MIT
"""Observes typed local adapters; never installs, discovers network hosts, or opens user files."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import os
import re
import subprocess
import tempfile

from backend.core import blender_adapter, freecad_adapter, inkscape_adapter

HOSTS = ("Blender", "FreeCAD", "Inkscape")


def _command(host):
    if host == "Blender":
        return [blender_adapter.runtime_binary(), "--version"]
    if host == "Inkscape":
        return [str(inkscape_adapter.runtime_binary()), "--version"]
    program, modules = freecad_adapter._runtime()
    return [str(program), "-I", "-c",
            "import os,sys; dll=os.add_dll_directory(sys.argv[1]) if sys.platform=='win32' else None;"
            "sys.path.insert(0,sys.argv[1]);import FreeCAD as a,Part;"
            "print('FreeCAD '+'.'.join(a.Version()[:3]))", str(modules)]


def _check(host, workspace):
    try:
        command = _command(host)
    except (blender_adapter.BlenderRefused, freecad_adapter.FreeCADRefused, inkscape_adapter.InkscapeRefused):
        return {"state": "missing", "version": None}
    try:
        with tempfile.TemporaryDirectory(dir=workspace, prefix="awl-host-probe-") as folder:
            env = {**os.environ, "XDG_CONFIG_HOME": str(Path(folder)/"config"),
                   "XDG_CACHE_HOME": str(Path(folder)/"cache"), "XDG_DATA_HOME": str(Path(folder)/"data"),
                   "BLENDER_USER_CONFIG": str(Path(folder)/"blender"), "QT_QPA_PLATFORM": "offscreen"}
            for k in ("XDG_CONFIG_HOME", "XDG_CACHE_HOME", "XDG_DATA_HOME", "BLENDER_USER_CONFIG"):
                Path(env[k]).mkdir()
            result = subprocess.run(command, cwd=folder, env=env, stdin=subprocess.DEVNULL,
                                    stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=6, check=True)
        # Keep only the short semantic version, not local installation paths/build logs.
        match = re.search(r"^"+host+r"\s+(\d+\.\d+(?:\.\d+)?)(?:\s|$)",
                          result.stdout.decode("utf-8","replace"), re.MULTILINE)
        if match is not None:
            return {"state": "available", "version": match[1]}
    except (OSError, subprocess.SubprocessError):
        pass
    return {"state": "check_failed", "version": None}


def check(workspace):
    with ThreadPoolExecutor(max_workers=len(HOSTS)) as pool:
        return {"scope": "workbench_host",
                "hosts": dict(zip(HOSTS, pool.map(lambda host: _check(host, workspace), HOSTS)))}
