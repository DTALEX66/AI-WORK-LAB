# SPDX-License-Identifier: MIT
from backend.core.design_runtime_paths import blender_windows, freecad_python, inkscape_windows


def test_standard_windows_roots_and_numerical_blender_order(tmp_path):
    env={"ProgramW6432": str(tmp_path)}
    def stub(path):
        p=tmp_path/path
        p.parent.mkdir(parents=True, exist_ok=True)
        p.touch()
        return p
    stub("Blender Foundation/Blender 4.9/blender.exe")
    new=stub("Blender Foundation/Blender 4.10/blender.exe")
    stub("Inkscape/bin/inkscape.exe")
    assert inkscape_windows(env) is None  # no console-capable entry
    ink=stub("Inkscape/bin/inkscape.com")
    exe=stub("FreeCAD 1.0/bin/python.exe")
    stub("FreeCAD 1.0/bin/FreeCAD.pyd")
    assert freecad_python(env,windows=True) is None
    stub("FreeCAD 1.0/bin/Part.pyd")
    assert blender_windows(env)==str(new)
    assert inkscape_windows(env)==ink
    assert freecad_python(env,windows=True)==(exe,exe.parent)
    assert freecad_python({**env,"AWL_FREECAD_PYTHON":str(exe)},windows=True) is None
    assert freecad_python({**env,"AWL_FREECAD_PYTHON":str(exe),
                          "AWL_FREECAD_MODULE_DIR":str(exe.parent)},windows=True)==(exe,exe.parent)
