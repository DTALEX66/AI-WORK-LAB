# SPDX-License-Identifier: MIT
"""Bounded, local, read-only media inspection; no editing or host execution."""
from __future__ import annotations

import base64
import binascii
from decimal import Decimal, InvalidOperation
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

MAX_VIDEO_BYTES = 8 * 1024 * 1024
MAX_VIDEO_BODY = 4 * ((MAX_VIDEO_BYTES + 2) // 3) + 262144
MAX_VIDEO_DURATION_MS = 15 * 60 * 1000
VIDEO_MIME = "video/mp4"
VIDEO_ROLE = "returned_video"


class VideoReturnError(ValueError):
    def __init__(self, status: int, code: str):
        super().__init__(code)
        self.status, self.code = status, code


def digest(body: bytes) -> str:
    return "sha256:" + hashlib.sha256(body).hexdigest()


def inspect_upload(value: object) -> tuple[dict, bytes]:
    """Validate an explicit MP4 upload; FFprobe is opt-in or local PATH only."""
    if not isinstance(value, dict) or set(value) != {"media_type", "content_base64"} or value["media_type"] != VIDEO_MIME:
        raise VideoReturnError(422, "VIDEO_RETURN_MEDIA_TYPE_UNSUPPORTED")
    encoded = value["content_base64"]
    if not isinstance(encoded, str) or not encoded or len(encoded) > 4 * ((MAX_VIDEO_BYTES + 2) // 3):
        raise VideoReturnError(413, "VIDEO_RETURN_SIZE_INVALID")
    try:
        body = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error) as exc:
        raise VideoReturnError(422, "VIDEO_RETURN_BASE64_INVALID") from exc
    if not 16 <= len(body) <= MAX_VIDEO_BYTES:
        raise VideoReturnError(413, "VIDEO_RETURN_SIZE_INVALID")
    box_size = int.from_bytes(body[:4], "big")
    # Conservative ISO BMFF admission: ftyp first, supported MP4 major brand;
    # not a replacement for demuxing or the eventual browser decode.
    if body[4:8] != b"ftyp" or not 16 <= box_size <= min(len(body), 4096) or body[8:12] not in {
        b"isom", b"iso2", b"mp41", b"mp42", b"avc1",
    }:
        raise VideoReturnError(422, "VIDEO_RETURN_CONTAINER_INVALID")
    executable = os.environ.get("AIWORK_FFPROBE") or shutil.which("ffprobe")
    if not executable or not Path(executable).is_absolute() or not Path(executable).is_file():
        raise VideoReturnError(503, "VIDEO_RETURN_PROBE_UNAVAILABLE")
    # A launcher that cannot start (broken shim, missing runtime) is a tool fault, not
    # rejected media: report it as unavailable instead of blaming the uploaded video.
    try:
        launcher = subprocess.run([executable, "-version"], stdin=subprocess.DEVNULL,
                                  stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                  timeout=10, check=False)
    except (OSError, subprocess.TimeoutExpired) as exc:
        raise VideoReturnError(503, "VIDEO_RETURN_PROBE_UNAVAILABLE") from exc
    if launcher.returncode or not launcher.stdout.strip():
        raise VideoReturnError(503, "VIDEO_RETURN_PROBE_UNAVAILABLE")
    try:
        with tempfile.TemporaryDirectory(prefix="aiwork-video-probe-") as temp:
            staged = Path(temp) / "returned.mp4"
            staged.write_bytes(body)
            child = subprocess.run([
                executable, "-v", "error", "-protocol_whitelist", "file", "-f", "mov",
                "-enable_drefs", "0", "-use_absolute_path", "0", "-probesize", "1048576",
                "-analyzeduration", "3000000", "-select_streams", "v:0",
                "-show_entries", "format=duration:stream=codec_name,width,height,duration",
                "-of", "json", str(staged),
            ], cwd=temp, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
               timeout=10, check=False)
    except (OSError, subprocess.TimeoutExpired) as exc:
        raise VideoReturnError(503, "VIDEO_RETURN_PROBE_UNAVAILABLE") from exc
    try:
        if child.returncode or len(child.stdout) > 8192:
            raise ValueError("probe refused")
        readback = json.loads(child.stdout)
        stream, = readback["streams"]
        width, height = stream["width"], stream["height"]
        stream_duration = Decimal(stream["duration"])
        container_duration = Decimal(readback["format"]["duration"])
        if (stream["codec_name"] != "h264" or type(width) is not int or type(height) is not int
                or not 1 <= width <= 3840 or not 1 <= height <= 2160
                or not stream_duration.is_finite() or not container_duration.is_finite()
                or not Decimal("0.001") <= stream_duration <= container_duration <= MAX_VIDEO_DURATION_MS / 1000):
            raise ValueError("media limits")
        duration_ms = int(stream_duration * 1000)
    except (KeyError, TypeError, ValueError, InvalidOperation, OverflowError) as exc:
        raise VideoReturnError(422, "VIDEO_RETURN_PROBE_REJECTED") from exc
    return {"role": VIDEO_ROLE, "media_type": VIDEO_MIME, "sha256": digest(body),
            "byte_size": len(body), "duration_ms": duration_ms, "width": width,
            "height": height, "codec": "h264", "inspection": "CONTAINER_PROBED"}, body


def verify_fixed_result(result: dict, attempt: dict, read_body) -> tuple[dict, bytes]:
    """Verify fixed return identity and stored bytes; no encoding or media re-probe."""
    from . import binding as binding_rules

    ref = result["raw"].get("returnedVideo")
    if ref is None:
        raise VideoReturnError(404, "VIDEO_RETURN_NOT_REGISTERED")
    binding = result.get("binding") or {}
    if (not isinstance(ref, dict) or ref.get("role") != VIDEO_ROLE
            or ref.get("media_type") != VIDEO_MIME
            or result["task_id"] != attempt["task_id"] or result["attempt_id"] != attempt["attempt_id"]
            or binding.get("binding_sha256") != attempt.get("binding_sha256")
            or binding_rules.canonical_digest(result["raw"]) != result["content_sha256"]):
        raise VideoReturnError(422, "VIDEO_RETURN_BINDING_INVALID")
    body = read_body(result["result_id"])
    if (not isinstance(body, bytes) or len(body) != ref.get("byte_size")
            or digest(body) != ref.get("sha256")):
        raise VideoReturnError(422, "VIDEO_RETURN_UNREADABLE")
    return ref, body


def time_range(value: object, ref: dict) -> dict:
    if not isinstance(value, dict) or set(value) != {"start_ms", "end_ms", "sha256"}:
        raise VideoReturnError(422, "VIDEO_REVIEW_RANGE_INVALID")
    start, end = value["start_ms"], value["end_ms"]
    if (type(start) is not int or type(end) is not int or value["sha256"] != ref["sha256"]
            or not 0 <= start <= end <= ref["duration_ms"]):
        raise VideoReturnError(422, "VIDEO_REVIEW_RANGE_INVALID")
    return {"start_ms": start, "end_ms": end, "sha256": ref["sha256"]}
