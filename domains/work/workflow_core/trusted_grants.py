# SPDX-License-Identifier: MIT
"""Read trusted local work-unit decisions; never issue or expand a grant."""
from __future__ import annotations

import json
import re
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

GRANT_SCOPE_ANY = "*"
GRANT_SCOPE_WORK_UNIT_PREFIX = "work-unit:"

# Match the producer's Z / UTC offset forms; compare the parsed instants,
# not spelling-dependent timestamp strings. No implicit local timezone.
_INSTANT = re.compile(
    r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}"
    r"(?:\.[0-9]{1,6})?(?:Z|[+-](?:[01][0-9]|2[0-3]):[0-5][0-9])"
)


def _nonblank_text(value: object) -> str:
    return value.strip() if isinstance(value, str) else ""


def _instant(value: object) -> datetime | None:
    text = _nonblank_text(value)
    if not _INSTANT.fullmatch(text):
        return None
    try:
        return datetime.fromisoformat(text).astimezone(timezone.utc)
    except (ValueError, OverflowError):
        return None


def _grant_id(entry: object) -> str:
    return _nonblank_text(entry.get("grant_id")) if isinstance(entry, dict) else ""


def load_grants(path: Path | str | None, *, now: str | None = None) -> tuple[dict[str, str], dict[str, Any]]:
    """Read each time so removing or expiring a decision takes effect on the next request.

    Absent or explicitly null expiry has historically meant no expiry. Any
    non-null expiry must name an actual instant with its timezone. A duplicated
    ID is ambiguous even if one row has expired or is malformed: none of its
    rows can silently replace the others.
    """
    state: dict[str, Any] = {"path": None, "readable": False, "grants": 0, "expired": 0,
                             "malformed": 0, "note": "没有配置授权记录路径，任何授权都解不开。"}
    if path is None:
        return {}, state
    grants_path = Path(path)
    state["path"] = grants_path.name
    try:
        if not grants_path.is_file():
            raise FileNotFoundError(grants_path.name)
        document = json.loads(grants_path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        state["note"] = f"授权记录不存在：{grants_path.name}（缺记录＝没有授权，不是放行）"
        return {}, state
    except (OSError, ValueError) as error:
        state["note"] = f"授权记录读不开：{type(error).__name__}，按没有授权处理。"
        return {}, state
    entries = document.get("grants") if isinstance(document, dict) else None
    if not isinstance(entries, list):
        state["note"] = "授权记录形状不对（grants 不是数组），按没有授权处理。"
        return {}, state

    moment = datetime.now(timezone.utc) if now is None else _instant(now)
    if moment is None:
        state["note"] = "授权核验时钟不是带时区的时间，按没有授权处理。"
        return {}, state
    counts = Counter(map(_grant_id, entries))
    resolved: dict[str, str] = {}
    for entry in entries:
        grant_id = _grant_id(entry)
        scope = _nonblank_text(entry.get("scope")) if isinstance(entry, dict) else ""
        if not grant_id or not scope or counts[grant_id] != 1:
            state["malformed"] += 1
            continue
        expires_at = entry.get("expires_at")
        if expires_at is not None:
            expiry = _instant(expires_at)
            if expiry is None:
                state["malformed"] += 1
                continue
            if expiry <= moment:
                state["expired"] += 1
                continue
        resolved[grant_id] = scope
    state.update(readable=True, grants=len(resolved),
                 note=f"本地授权记录已读：{len(resolved)} 条有效（内容不对外投影）。")
    return resolved, state


def grant_covers(scope: str | None, work_unit_id: str) -> bool:
    """Resolve only the existing explicit wildcard or the exact work-unit scope."""
    text = _nonblank_text(scope)
    unit = _nonblank_text(work_unit_id)
    return bool(unit) and (text == GRANT_SCOPE_ANY or text == f"{GRANT_SCOPE_WORK_UNIT_PREFIX}{unit}")
