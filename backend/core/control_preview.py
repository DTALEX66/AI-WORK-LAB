# SPDX-License-Identifier: MIT
"""Strict HTTP-only preview of two public control contract documents."""
from __future__ import annotations

import json
import os
import re
import stat
from datetime import datetime
from pathlib import Path

from domains.work.control.control_service import OPERATIONS

_READ_ROOT = "packages/contracts/schemas/workflow/"
HTTP_CONFIG_TARGETS = frozenset({
    _READ_ROOT + "control-operation.schema.json",
    _READ_ROOT + "control-operation-result.schema.json",
})
_CONTRACT_SCOPE = frozenset({
    "packages/contracts/", "packages/contracts/schemas/", _READ_ROOT,
})
_KEY = re.compile(r"[A-Za-z_$][A-Za-z0-9_$-]*(?:\.[A-Za-z_$][A-Za-z0-9_$-]*)*")
_MAX_CONFIG = 128 * 1024


def _regular_configuration(info):
    return (stat.S_ISREG(info.st_mode) and info.st_nlink == 1
            and info.st_ino and 0 <= info.st_size <= _MAX_CONFIG)


def _windows_final_path(fd: int) -> str:
    """Resolve the *opened handle*, not the caller's spelling or a later lookup."""
    import ctypes
    import msvcrt
    from ctypes import wintypes

    api = ctypes.WinDLL("kernel32", use_last_error=True).GetFinalPathNameByHandleW
    api.argtypes = (wintypes.HANDLE, wintypes.LPWSTR, wintypes.DWORD, wintypes.DWORD)
    api.restype = wintypes.DWORD
    result = ctypes.create_unicode_buffer(32768)
    count = api(msvcrt.get_osfhandle(fd), result, len(result), 0)
    if not 0 < count < len(result):
        raise OSError("unable to identify opened configuration file")
    path = result.value
    prefix = "\\\\?\\"
    if not path.startswith(prefix) or path.startswith(prefix + "UNC\\"):
        raise OSError("configuration file is not on the local path")
    return os.path.normcase(path[len(prefix):])


def _open_configuration(root: Path, relative: str) -> int:
    parts = relative.split("/")
    if os.name == "nt":
        current = root
        for part in parts:
            current = current / part
            info = current.lstat()
            if (stat.S_ISLNK(info.st_mode)
                    or getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT):
                raise OSError("configuration path includes a link or reparse point")
        fd = os.open(current, os.O_RDONLY | os.O_BINARY)
        try:
            if _windows_final_path(fd) != os.path.normcase(str(current)):
                raise OSError("configuration resolved to a different path")
        except BaseException:
            os.close(fd)
            raise
        return fd

    # POSIX: each lookup is relative to the directory we actually opened. Refuse
    # a link at every component, and no pathname lookup is needed after opening.
    directory = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        for part in parts[:-1]:
            child = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=directory)
            os.close(directory)
            directory = child
        return os.open(parts[-1], os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=directory)
    finally:
        os.close(directory)


def _read_configuration(root: Path, relative: str) -> dict:
    if relative not in HTTP_CONFIG_TARGETS:
        raise OSError("configuration target is not registered")
    with os.fdopen(_open_configuration(root.resolve(strict=True), relative), "rb") as source:
        if not _regular_configuration(os.fstat(source.fileno())):
            raise OSError("configuration is not a bounded, unlinked regular file")
        data = source.read(_MAX_CONFIG + 1)
        if len(data) > _MAX_CONFIG:
            raise OSError("configuration is too large")
    parsed = json.loads(data.decode("utf-8"))
    if not isinstance(parsed, dict):
        raise ValueError("configuration must be a mapping")
    return parsed


_IDEMPOTENCY_KEY = re.compile(r"[A-Za-z0-9_.-]{8,200}")

_REQUESTED_AT = re.compile(
    r"[0-9]{4}-[0-9]{2}-[0-9]{2}[Tt][0-9]{2}:[0-9]{2}:[0-9]{2}"
    r"(?:\.[0-9]+)?(?:[Zz]|[+-](?:[01][0-9]|2[0-3]):[0-5][0-9])"
)


def _valid_requested_at(value):
    # jsonschema's optional RFC3339 dependency is not present in all packaged builds.
    if not isinstance(value, str) or not _REQUESTED_AT.fullmatch(value):
        return False
    try:
        datetime.fromisoformat(value.upper())
    except ValueError:
        return False
    return True


def _correlation(request, spec):
    key = request.get("idempotency_key")
    return {"operation": spec.operation if spec else "unknown",
            "idempotency_key": key if isinstance(key, str) and _IDEMPOTENCY_KEY.fullmatch(key)
            else "unparsed"}


def preview_config(plane, request: dict) -> tuple[int, dict]:
    """Never delegate to execute(): expanding its operation set must not open HTTP writes."""
    operation = request.get("operation")
    spec = OPERATIONS.get(operation) if isinstance(operation, str) else None
    correlation = _correlation(request, spec)

    def refusal(http_status, status, code, reason):
        return http_status, plane.result(spec, status, code, reason, request=correlation)

    if not plane._validator.is_valid(request) or not _valid_requested_at(request.get("requested_at")):
        # jsonschema errors can quote raw user values. Keep original values and local paths out.
        return refusal(400, "REFUSED", "INVALID_REQUEST", "请求不符合控制面合同。")
    if operation != "config.diff":
        return refusal(409, "NOT_IMPLEMENTED", "CONTROL_HTTP_OPERATION_NOT_IMPLEMENTED",
                       "统一 HTTP 控制面只提供公开合同结构预览，不执行该操作。")

    payload = request["payload"]
    target = payload.get("target_file")
    field = payload.get("field")
    if (set(payload) - {"target_file", "field", "value"}
            or not isinstance(target, str) or not isinstance(field, str)
            or len(field) > 192 or not _KEY.fullmatch(field)):
        return refusal(400, "REFUSED", "DIFF_INPUT_INVALID", "配置预览必须指定固定文件及有效点分键路径。")
    if target not in HTTP_CONFIG_TARGETS:
        return refusal(409, "REFUSED", "CONFIG_PREVIEW_TARGET_NOT_ALLOWED", "目标不在公开合同预览清单。")
    if not set(request["scope"]["boundaries"]) <= _CONTRACT_SCOPE | {target}:
        return refusal(409, "REFUSED", "CONFIG_PREVIEW_SCOPE_NOT_ALLOWED", "范围不在预览允许的公开合同目录。")

    # The fixed catalogue narrows authority; request parameters do not create it.
    decision = plane.gate.evaluate(spec.action, target=target, scope=_READ_ROOT)
    if decision.status.value != "allowed":
        return refusal(409, "REFUSED", "CONFIG_PREVIEW_POLICY_REFUSED", "本地策略未放行此配置预览。")
    try:
        node = _read_configuration(plane.project_root, target)
    except (OSError, ValueError, RecursionError):
        return refusal(409, "REFUSED", "CONFIG_PREVIEW_UNAVAILABLE", "不能核实这是可读的普通公开合同文件。")

    present = True
    for key in field.split("."):
        if not isinstance(node, dict) or key not in node:
            present = False
            break
        node = node[key]
    return 200, plane.result(
        spec, "PLANNED", spec.reason_code, "已检查公开合同的键结构，未读取值作返回，未执行写入。",
        request=correlation,
        receipt=None, evidence="SYNTHETIC",
        readback={"plan_only": True, "written": False, "target": target,
                  "changes": [{"field": field, "before": "<read-only: value not projected>",
                               "after_declared": payload.get("value") is not None,
                               "present_before": present, "presenceBasis": "KEY_PATH_RESOLVES"}],
                  "next": "此 HTTP 入口只提供公开合同结构预览，不开放配置写入。"})
