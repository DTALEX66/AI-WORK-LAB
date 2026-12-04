# SPDX-License-Identifier: MIT
"""V35: the owner's decision channel decides nothing until a named person decides something.

``L10#0`` blocks this batch on 32 source files that no machine may classify. Two earlier
weaknesses made that queue cost more than it should and say less than it did:

* the register's own ``decision_how`` told the owner to write the category into the
  ``authority`` column of ``migration/source-coverage-*.csv`` -- but ``class`` is recomputed by
  ``adjudicate_unregistered()`` on every rebuild, so a hand-written decision was overwritten by
  the next generator run. The instruction and the mechanism disagreed;
* the rows arrived as bare paths with no evidence attached, so answering them meant re-deriving
  the whole list again (which is exactly why the count used to be a one-off script's output).

``config/unregistered-adjudications.json`` is the channel that fixes both: per row a proposed
category, a cite whose anchor names the text it points at (``path::符号`` in code, ``path::#片段``
in prose and in generated rows -- a bare line number was shown here to point at the wrong row and
the wrong sentence while still "resolving"), and a ``decided_by`` that is null until a person
fills it. The nodes below pin the property that makes that safe -- an undecided row stays pending
however the file is written -- the byte-binding that stops a decision about one revision being
reused for another, and the fact that an anchor can actually break.
"""
from __future__ import annotations

import ast
import importlib
import json
import subprocess
import sys
from pathlib import Path

TARGET_ROOT = Path(__file__).resolve().parents[2]
SCRIPTS = TARGET_ROOT / "scripts"
CHANNEL = TARGET_ROOT / "config" / "unregistered-adjudications.json"
sys.path.insert(0, str(SCRIPTS))
import build_source_coverage as coverage  # noqa: E402

CATEGORIES = coverage.DECISION_OPTIONS


def _channel() -> dict:
    return json.loads(CHANNEL.read_text(encoding="utf-8-sig"))


def _queue() -> list[dict]:
    import build_blocker_register as blockers
    items = blockers.build()["items"]
    return [row for item in items if item["id"] == "L10#0" for row in item["owner_queue"]]


def test_the_shipped_channel_proposes_every_pending_row_and_decides_none():
    """The pending queue is exactly the set of proposals lacking a decision."""
    document = _channel()
    rows = document["rows"]
    pending = [row for row in rows if not str(row.get("decided_by") or "").strip()]
    decided = [row for row in rows if row not in pending]
    keys = lambda entries: {(row["repo"], row["path"], row["source_sha256"]) for row in entries}
    assert rows and len(keys(rows)) == len(rows)
    assert keys(_queue()) == keys(pending)
    assert all(row["proposed_category"] in CATEGORIES for row in rows)
    assert all(row["category"] in CATEGORIES and row.get("decided_at")
               and row.get("reason") for row in decided)
    assert all(row.get("authorization") for row in decided if row["decided_by"].startswith("Codex"))
    assert document["counts"]["decided"] == len(decided), document["counts"]


def test_every_cite_is_a_content_anchor_that_resolves():
    """Every row's authority must name the text it points at; a bare line number is not evidence.

    The node that shipped first accepted ``path:NNN`` as "in range and not blank", and that is why
    two rows went on citing ``PROJECT_CURRENT.md:212`` after a §五 edit moved that line onto an
    unrelated sentence, and why six rows cited a *neighbouring* row of the very coverage register
    they describe: a line number is a fact about the last build, not about the claim. Now a row
    whose anchor matches no line, or matches more than one, is a failure of this file.
    """
    tracked = {p.decode("utf-8", "surrogateescape") for p in subprocess.run(
        ["git", "ls-files", "-z"], cwd=str(TARGET_ROOT), capture_output=True,
        timeout=300).stdout.split(b"\0") if p}
    module = importlib.import_module("build_unregistered_adjudications")
    bare, unresolved = [], []
    for row in _channel()["rows"]:
        cite = row["authority"]
        if "::" not in cite:
            bare.append((row["path"], cite))
            continue
        path_text, _, anchor = cite.rpartition("::")
        if path_text not in tracked:
            unresolved.append((row["path"], cite, "target not tracked"))
            continue
        if anchor.startswith("#"):
            hits = [line for line in (TARGET_ROOT / path_text).read_text(
                encoding="utf-8", errors="replace").splitlines() if anchor[1:] in line]
            if len(hits) != 1:
                unresolved.append((row["path"], cite, "%d lines carry the anchor" % len(hits)))
            continue
        tree = ast.parse((TARGET_ROOT / path_text).read_text(encoding="utf-8"))
        defined = set()
        for node in tree.body:
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
                defined.add(node.name)
            elif isinstance(node, ast.Assign):
                defined.update(t.id for t in node.targets if isinstance(t, ast.Name))
        if anchor not in defined:
            unresolved.append((row["path"], cite, "symbol not defined"))
    assert bare == [], ("这些格的出处仍是行号，被引文件一改就悄悄指错：" + str(bare))
    assert unresolved == [], unresolved
    # the generator must reach the same answer from its own side, or the two readings of
    # "resolved" would drift apart and the register would keep printing 0 unresolved
    stale = [row["authority"] for row in _channel()["rows"]
             if not module.cite_resolves(module.check_cite(row["authority"]))]
    assert stale == [], stale


def test_an_anchor_that_matches_no_line_or_several_is_not_a_resolution(tmp_path, monkeypatch):
    """The anchors can fail: absent text refuses, and so does text that is not unique.

    Without the ambiguous half, an anchor like ``#OWNER_DECISION_PENDING`` would "resolve" against
    a register where every second row contains it, and the row would look evidenced while pointing
    at nothing in particular.
    """
    module = importlib.import_module("build_unregistered_adjudications")
    monkeypatch.setattr(module, "ROOT", tmp_path)
    (tmp_path / "evidence.csv").write_text(
        "id,class\nfirst,OWNER_DECISION_PENDING\nsecond,OWNER_DECISION_PENDING\n",
        encoding="utf-8",
    )
    absent = module.check_cite("evidence.csv::#missing row")
    assert not module.cite_resolves(absent), absent
    ambiguous = module.check_cite("evidence.csv::#OWNER_DECISION_PENDING")
    assert not module.cite_resolves(ambiguous), ambiguous
    unique = module.check_cite("evidence.csv::#first,OWNER_DECISION_PENDING")
    assert module.cite_resolves(unique), unique


def test_the_channel_builder_checks_without_writing_and_refuses_an_unknown_flag(tmp_path, monkeypatch):
    """``--check`` used to be no flag at all: an unknown argument was ignored and the file was written.

    Discovered by typing it: the register came back "verified" with ``written`` in the output while
    nobody asked for a write. A mode that does not exist has to be an error, and a check must not
    move a byte.
    """
    module = importlib.import_module("build_unregistered_adjudications")
    shipped = CHANNEL.read_bytes()
    assert module.main(["build_unregistered_adjudications.py", "--chek"]) == 2, (
        "一个不存在的旗标被当成没看见，下一句就是写盘")
    assert CHANNEL.read_bytes() == shipped, "未知旗标那一趟还是改了登记表字节"

    control = CHANNEL
    assert module.main(["build_unregistered_adjudications.py", "--check"]) == 0
    assert CHANNEL.read_bytes() == shipped, "--check 写了字节：它必须只是读者"

    other = CHANNEL.with_name("unregistered-adjudications.mutated.json")
    other.write_bytes(b"{\n  \"rows\": []\n}\n")
    original = module.OUT
    try:
        module.OUT = other
        assert module.main(["build_unregistered_adjudications.py", "--check"]) == 1, (
            "登记表与现算结果不一致时 --check 仍然报 0")
    finally:
        module.OUT = original
        other.unlink()

    recorded = next(row for row in json.loads(shipped)["rows"] if row.get("decided_by"))
    config = tmp_path / "config"
    config.mkdir()
    copied = config / CHANNEL.name
    copied.write_bytes(shipped)
    queue = [{field: recorded[field] for field in ("repo", "path", "source_sha256")}]
    (config / "blocker-register.json").write_text(json.dumps({"items": [
        {"id": "L10#0", "owner_queue": queue},
    ]}), encoding="utf-8")
    monkeypatch.setattr(module, "ROOT", tmp_path)
    monkeypatch.setattr(module, "OUT", copied)
    assert module.main(["build_unregistered_adjudications.py"]) == 1
    assert copied.read_bytes() == shipped


def test_a_moved_anchor_line_does_not_reach_the_persisted_bytes(tmp_path):
    """A register whose bytes depend on where a line happens to sit is not re-derivable.

    This is the shape that actually happened, not a hypothetical: editing one bullet near the top of
    ``PROJECT_CURRENT.md`` moved two rows' anchors from line 214 to line 219, and because the
    read-out stored that number, the whole channel came back ``DRIFT`` -- ``--check`` rc=1 with every
    claim in the file still true. The plant here is the same shift; the guard is that a shift must
    change the live read-out and must not change the written document.

    The second half is what keeps this from being a vacuous pass: with the position left in
    (the pre-fix shape), the same plant has to move the bytes. Without it, an assertion that "nothing
    changed" would also pass on a builder that never reads the file at all.
    """
    module = importlib.import_module("build_unregistered_adjudications")
    shipped = CHANNEL.read_bytes()
    original_check = module.check_cite
    original_out = module.OUT

    def shifted(cite):
        record = original_check(cite)
        if record.get("line") is not None:
            record["line"] += 5          # what the +5-line edit really did to these two rows
        return record

    module.check_cite = shifted
    try:
        moved = [module.check_cite(row["authority"]).get("line") for row in _channel()["rows"]
                 if "::#" in row["authority"]]
        assert any(value is not None for value in moved), moved
        fixed = tmp_path / "position-dropped.json"
        fixed.write_bytes(shipped)
        module.OUT = fixed
        assert module.main([]) == 0
        assert fixed.read_bytes() == shipped, (
            "锚的**行号**进了登记表字节：被引文件上方一加行，这份表就再也复现不出来")

        kept = tmp_path / "position-kept.json"
        kept.write_bytes(shipped)
        module.OUT = kept
        module.NOT_PERSISTED = ()        # the pre-fix shape: the number is stored
        assert module.main([]) == 0
        assert kept.read_bytes() != shipped, (
            "把行号留下也没让字节变——那上面那条断言什么都没证明，这个反例是空的")
    finally:
        module.check_cite = original_check
        module.OUT = original_out
        module.NOT_PERSISTED = ("line",)


def test_the_persisted_channel_carries_no_line_number_at_all():
    """The prose says these rows have no line-number anchors; the bytes on disk have to agree.

    ``authority`` was already free of ``path:NNN`` (the node above proves each anchor resolves), but
    the same document still stored a resolved line per row. A reader who was told "0 条行号锚" and
    then found ``"line": 214`` inside it had been given a claim the file could not keep.
    """
    document = json.loads(CHANNEL.read_text(encoding="utf-8"))

    def positions(node, trail="rows"):
        if isinstance(node, dict):
            for key, value in node.items():
                if key == "line":
                    yield "%s.%s" % (trail, key)
                else:
                    yield from positions(value, "%s.%s" % (trail, key))
        elif isinstance(node, list):
            for index, value in enumerate(node):
                yield from positions(value, "%s[%d]" % (trail, index))

    found = list(positions(document))
    assert found == [], "这些位置存的是行号，登记表因此不可复现：%s" % found[:6]
    # ... while the question the anchors do answer -- uniqueness of the match -- is still in there
    assert all("matches" in row["cite_check"] for row in document["rows"]
               if "fragment" in row["cite_check"]), \
        "去掉行号时把命中条数也一起去掉了：那就没有东西能说明锚是唯一的"


def test_a_proposal_without_a_decider_changes_no_class(tmp_path):
    """Pointing the adjudicator at proposed-only rows must fall through to the pending answer."""
    module = _reloaded_with_channel(tmp_path, decided=[])
    rel = _channel()["rows"][0]["path"]
    digest = _channel()["rows"][0]["source_sha256"]
    verdict = module.adjudicate_unregistered(_channel()["rows"][0]["repo"],
                                             tmp_path / "no-such-source-repo", rel, {}, digest)
    assert verdict[0] == "OWNER_DECISION_PENDING", verdict


def test_a_named_decision_applies_to_those_bytes_and_to_no_others(tmp_path):
    """The two properties that make the channel safe to fill in: a name, and the exact bytes.

    Planting is done against a temporary copy of the channel file, never against the tracked
    one, and the missing-source-root path proves the ruling short-circuits before any disk read
    -- so it cannot quietly be the ladder's own answer dressed up as the owner's.
    """
    row = _channel()["rows"][0]
    decided = dict(row, category="UNREGISTERED_DEV_TOOLING", decided_by="DTALEX66",
                   decided_at="2026-11-06", reason="样例：具名真人的判定")
    module = _reloaded_with_channel(tmp_path, decided=[decided])
    gone = Path(tmp_path / "no-such-source-repo")

    verdict = module.adjudicate_unregistered(row["repo"], gone, row["path"], {}, row["source_sha256"])
    assert verdict[0] == "UNREGISTERED_DEV_TOOLING", verdict
    assert verdict[1] == row["authority"], verdict
    other_repo = "work" if row["repo"] == "design" else "design"
    foreign = module.adjudicate_unregistered(other_repo, gone, row["path"], {}, row["source_sha256"])
    assert foreign[0] == "OWNER_DECISION_PENDING", foreign
    assert "DTALEX66" in verdict[2], verdict

    other = module.adjudicate_unregistered(row["repo"], gone, row["path"], {}, "0" * 64)
    assert other[0] == "OWNER_DECISION_PENDING", \
        ("换了字节还沿用同一条判定：那判定说的是另一个版本的内容", other)


def test_an_unnamed_or_unclassifiable_decision_is_refused_not_ignored(tmp_path):
    """A row that claims to be decided but cannot say by whom, or into what, is a defect."""
    row = _channel()["rows"][0]
    for broken, expect in (
            (dict(row, category="UNREGISTERED_INVENTED_CLASS", decided_by="someone"),
             "OWNER_DECISION_CATEGORY_UNKNOWN"),
            (dict(row, category="UNREGISTERED_DEV_TOOLING", decided_by="x", authority=""),
             "OWNER_DECISION_WITHOUT_AUTHORITY")):
        module = _reloaded_with_channel(tmp_path, decided=[broken])
        try:
            module.adjudicate_unregistered(row["repo"], tmp_path / "gone", row["path"], {},
                                           row["source_sha256"])
        except SystemExit as exit_error:
            assert expect in str(exit_error), (expect, str(exit_error))
        else:
            raise AssertionError("坏判定被静默接受：%s" % expect)


def _reloaded_with_channel(tmp_path: Path, decided: list[dict]):
    """A module whose channel is a temp copy: proposals plus the planted decisions."""
    rows = [dict(row, decided_by=None) for row in _channel()["rows"]]
    by_path = {(row["repo"], row["path"], row["source_sha256"]): row for row in rows}
    for row in decided:
        by_path[(row["repo"], row["path"], row["source_sha256"])].update(row)
    path = tmp_path / "unregistered-adjudications.json"
    path.write_text(json.dumps(dict(rows=rows), ensure_ascii=False), encoding="utf-8")
    sys.modules.pop("build_source_coverage", None)
    module = importlib.import_module("build_source_coverage")
    module.ADJUDICATIONS = path
    module._DECISIONS = None
    return module
