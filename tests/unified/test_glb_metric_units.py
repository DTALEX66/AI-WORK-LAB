# SPDX-License-Identifier: MIT
"""Boundary tests for native exporter GLB meter normalization."""
import json
import struct

import pytest

from backend.core.blender_adapter import BlenderRefused, normalize_glb_meters


def tiny_glb():
    doc = {"asset": {"version": "2.0"}, "scenes": [{"nodes": [0]}], "scene": 0,
           "nodes": [{"translation": [175, 0, 0]}], "buffers": [{"byteLength": 4}]}
    data = json.dumps(doc).encode()
    data += b" " * (-len(data) % 4)
    remaining = struct.pack("<I4s", 4, b"BIN\x00") + b"abcd"
    return (struct.pack("<4sII", b"glTF", 2, 20 + len(data) + len(remaining)) +
            struct.pack("<I4s", len(data), b"JSON") + data + remaining)


def test_scale_wraps_scene_roots_without_modifying_translations_or_binary_chunk():
    data = tiny_glb()
    out = normalize_glb_meters(data, .01)
    chunk_size = struct.unpack_from("<I", out, 12)[0]
    doc = json.loads(out[20:20 + chunk_size])
    assert doc["scenes"][0]["nodes"] == [1]
    assert doc["nodes"][0]["translation"] == [175, 0, 0]
    assert doc["nodes"][1]["children"] == [0]
    assert doc["nodes"][1]["scale"] == [.01, .01, .01]
    assert chunk_size % 4 == 0 and struct.unpack_from("<I", out, 8)[0] == len(out)
    prior_size = struct.unpack_from("<I", data, 12)[0]
    assert data[20 + prior_size:] == out[20 + chunk_size:]
    assert normalize_glb_meters(data, 1.0) == data


@pytest.mark.parametrize("factor", (0, -1, True, float("nan"), float("inf")))
def test_invalid_scale_is_refused(factor):
    with pytest.raises(BlenderRefused, match="BLENDER_GLB_UNIT_SCALE_UNSUPPORTED"):
        normalize_glb_meters(tiny_glb(), factor)


def test_malformed_header_is_refused_at_scale_one():
    with pytest.raises(BlenderRefused, match="BLENDER_GLB_HEADER_INVALID"):
        normalize_glb_meters(b"bad", 1.0)
