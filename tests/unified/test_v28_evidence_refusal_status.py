# SPDX-License-Identifier: MIT
"""The retired projection URL cannot read a historical ledger or imply a pass."""
from __future__ import annotations

import sys
from pathlib import Path

import pytest

TARGET_ROOT = Path(__file__).resolve().parents[2]
for _entry in (str(TARGET_ROOT), str(TARGET_ROOT / "domains" / "design")):
    if _entry not in sys.path:
        sys.path.insert(0, _entry)

from design_lab import http_service  # noqa: E402
from design_lab.governance import evidence_readback  # noqa: E402

def test_the_refusal_classes_are_kept_apart_in_the_table(server):
    status, body = server.client.get("/api/evidence-projection")
    assert status == 409
    assert set(body) == {"error", "replacement", "meaning"}
    assert body["error"] == "EVIDENCE_PROJECTION_RETIRED"


def test_the_route_answers_409_with_a_name_and_never_with_an_empty_readback(server):
    status, body = server.client.get("/api/evidence-projection")
    assert status == 409, (status, body)
    assert body["replacement"] == "/api/v1/qualification-evidence"
    assert "AIWORKLAB" in body["meaning"]
    assert not {"receipts", "totals", "ledger", "detail"} & body.keys(), body


def test_a_planted_refusal_of_another_class_keeps_its_own_status(server, monkeypatch):
    """The old reader cannot be reached, including if it would fail."""
    def fail(*args, **kwargs):
        pytest.fail("the retired route called the legacy evidence projection")

    monkeypatch.setattr(evidence_readback, "projection", fail)
    monkeypatch.setattr(http_service, "evidence_projection", fail, raising=False)
    status, body = server.client.get("/api/evidence-projection")
    assert (status, body["error"]) == (409, "EVIDENCE_PROJECTION_RETIRED")


def test_the_absence_is_a_fact_about_this_checkout_not_about_a_broken_store():
    """The packaged ledger exists; the route must not silently start reading it as ours."""
    packaged = (TARGET_ROOT / "domains/design/design_lab/resources/repo"
                / evidence_readback.reporting.LEDGER)
    own = TARGET_ROOT / evidence_readback.reporting.LEDGER
    assert packaged.is_file(), "DESIGN-LAB 的账本应作为包内来源材料留在仓内"
    assert not own.exists(), (
        "若本检出哪天放进了自己的账本，这条测试要连同路由的判定一起更新，而不是让它悄悄绿")
    with pytest.raises(evidence_readback.EvidenceReadbackError) as raised:
        evidence_readback.projection()
    assert raised.value.code == "EVIDENCE_LEDGER_ABSENT", raised.value.code
    assert any(evidence_readback.reporting.LEDGER in str(item)
               for item in raised.value.details), raised.value.details
