# SPDX-License-Identifier: MIT
import pytest
from backend.core.inkscape_adapter import InkscapeRefused, edit_cad_title


def test_missing_inkscape_does_not_emit_native_or_preview(tmp_path, monkeypatch):
    monkeypatch.setenv("AWL_INKSCAPE_BIN", str(tmp_path / "missing"))
    with pytest.raises(InkscapeRefused, match="INKSCAPE_RUNTIME_NOT_AVAILABLE"):
        edit_cad_title({}, "ATELIER / 01", "warm", workspace=tmp_path)
    assert not list(tmp_path.iterdir())


@pytest.mark.parametrize(("title","palette","error"), [
    ("", "warm", "TITLE"), ("LINE\nBREAK", "warm", "TITLE"),
    ("TITLE", "raw_color", "PALETTE"), ("TITLE", [], "PALETTE"),
])
def test_inkscape_only_accepts_typed_title_and_palette(tmp_path, title, palette, error):
    with pytest.raises(InkscapeRefused, match=f"INKSCAPE_{error}_INVALID"):
        edit_cad_title({}, title, palette, workspace=tmp_path)
    assert not list(tmp_path.iterdir())


@pytest.mark.parametrize("fill", ["red", "#abc", False, None, "#2168AF;export-do"])
def test_accent_fill_rejects_untyped_actions(tmp_path, fill):
    from backend.core.inkscape_adapter import recolor_artwork_accent

    with pytest.raises(InkscapeRefused, match="INKSCAPE_ACCENT_FILL_INVALID"):
        recolor_artwork_accent(b"", {}, fill, workspace=tmp_path)
    assert not list(tmp_path.iterdir())
