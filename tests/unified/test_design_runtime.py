# SPDX-License-Identifier: MIT
from backend.core import design_runtime


def test_readiness_has_no_claim_when_local_adapters_are_missing(tmp_path, monkeypatch):
    absent = str(tmp_path / "missing")
    monkeypatch.setenv("AWL_BLENDER_BINARY", absent)
    monkeypatch.setenv("AWL_FREECAD_MODULE_DIR", absent)
    monkeypatch.setenv("AWL_INKSCAPE_BIN", absent)
    status = design_runtime.check(tmp_path)
    assert status["scope"] == "workbench_host"
    assert status["hosts"] == {h: {"state": "missing", "version": None} for h in design_runtime.HOSTS}
    assert not list(tmp_path.iterdir())


def test_exist_but_failed_version_command_does_not_claim_installed(tmp_path, monkeypatch):
    import sys
    monkeypatch.setenv("AWL_INKSCAPE_BIN", sys.executable)
    assert design_runtime._check("Inkscape", tmp_path) == {"state": "check_failed", "version": None}
