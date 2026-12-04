# SPDX-License-Identifier: MIT
"""V14: the registers and packaged assets this rework now claims, checked as data.

The claims below were made in prose during the rework and prose cannot be audited, so
each is turned into a recomputation here:

* the source-coverage register must account for **every** non-ignored file in both
  read-only sources, with no row in a class that means "we did not look";
* the F01 disposition register must stay at the audited 198 registered-but-uncopied
  WORK paths, each with a digest and a stated reason;
* the two F06 gaps that were closable offline are closed in fact: the host bridge
  script must be reachable at the path the adapter probes and byte-identical to the
  source of truth, and the control plane must parse a YAML document instead of
  reporting `DOCUMENT_UNPARSEABLE`;
* since 2026-11-01, the owner-rule destination columns must carry a closed vocabulary:
  the enumeration the builder declares and the values the published rows actually hold
  differ by the empty set in both directions, every value is recomputed from the
  archive ledger rather than remembered, and each refusal is planted and proven red.
"""
from __future__ import annotations

import csv
import collections
import hashlib
import io
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import pytest

TARGET_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(TARGET_ROOT / "scripts"))
#: venv 解释器的布局是平台的，不是机器的：Windows 是 Scripts/python.exe，POSIX 是 bin/python（审计 N05）。
VENV_PYTHON = str(TARGET_ROOT / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python"))
BRIDGE_PACKAGED = (TARGET_ROOT / "domains" / "design" / "design_lab" / "resources"
                   / "adobe" / "photoshop-native-assemble.jsx")
BRIDGE_SOURCE_OF_TRUTH = (TARGET_ROOT / "integrations" / "hosts" / "adobe"
                          / "photoshop-reconstruction" / "legacy-assemble.jsx")
def _read(csv_path: Path) -> list[dict]:
    with csv_path.open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


_COVERAGE_MODULE = None


def _coverage_module():
    """The coverage builder as a module object, so one rule has one implementation."""
    global _COVERAGE_MODULE
    if _COVERAGE_MODULE is None:
        import importlib.util
        spec = importlib.util.spec_from_file_location(
            "build_source_coverage_live", TARGET_ROOT / "scripts" / "build_source_coverage.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        _COVERAGE_MODULE = module
    return _COVERAGE_MODULE


def test_prose_authority_cites_point_at_a_section_and_stay_valid_when_prose_grows(tmp_path):
    """A citation into prose must survive somebody editing the prose; a line number cannot.

    42 rows used to cite ``docs/CODEX-AUDIT-ENTRY.md:140``. Every section appended below line 140
    left the citation "resolvable" while it silently pointed at whatever had slid into that row,
    and every section appended ABOVE it moved all 42 at once. So the cite now names the section,
    and this test writes a document, cites it, then grows the document inside and after that
    section: the cite still resolves, and an anchor that no heading carries -- or that two do --
    is refused. The planted refusals are the point: without them the resolver could be vacuous.
    """
    module = _coverage_module()
    root = tmp_path / "clone"
    docs = root / "docs"
    docs.mkdir(parents=True)
    original = module.REPO_ROOT
    module.REPO_ROOT = root
    try:
        (docs / "entry.md").write_text(
            "# 标题\n\n## 4. 复核步骤\n\n关键句 NOT_RUN 在这里\n\n## 5. 下一节\n\n别的\n",
            encoding="utf-8")
        assert module.resolve_authority_cite("docs/entry.md#§4") == (True, "section §4")
        # paragraphs added inside and after the cited section must not move the citation
        (docs / "entry.md").write_text(
            "# 标题\n\n## 4. 复核步骤\n\n" + "\n".join("新增段落 %d" % i for i in range(40))
            + "\n\n关键句 NOT_RUN 在这里\n\n## 5. 下一节\n\n"
            + "\n".join("尾部段落 %d" % i for i in range(40)) + "\n", encoding="utf-8")
        assert module.resolve_authority_cite("docs/entry.md#§4")[0] is True
        # and the anchor the builder writes for a needle inside that section is the section
        # itself: the producing rule and the checking rule are the same function
        scanned = module.AUTHORITY_SCANNED
        module.AUTHORITY_SCANNED = dict(scanned, entry=docs / "entry.md")
        try:
            assert module._line_of("entry", "关键句 NOT_RUN 在这里") == "docs/entry.md#§4"
        finally:
            module.AUTHORITY_SCANNED = scanned
        bad = module.resolve_authority_cite("docs/entry.md#§9")
        assert bad[0] is False and "no heading resolves" in bad[1], bad
        (docs / "twin.md").write_text("## 4. a\n\nx\n\n## 4. b\n\ny\n", encoding="utf-8")
        ambiguous = module.resolve_authority_cite("docs/twin.md#§4")
        assert ambiguous[0] is False and "ambiguous" in ambiguous[1], ambiguous
        assert module.resolve_authority_cite("docs/nope.md#§4")[0] is False
        assert module.resolve_authority_cite("docs/entry.md:99999")[0] is False
        assert module.resolve_authority_cite("docs/entry.md:1:2")[0] is False
        assert module.resolve_authority_cite("docs/entry.md:AUTHORITY_NOT_FOUND")[0] is False
        assert module.resolve_authority_cite("")[0] is False
    finally:
        module.REPO_ROOT = original


def test_a_code_authority_is_anchored_on_the_definition_not_on_a_line_number(tmp_path):
    """The register's self-citations moved 152 of 294 rows onto a different construct; now they cannot.

    Measured on 2026-11-04 against the registers as published: 152 of the 294 line-number cites no
    longer sat inside the def, class or assignment that produced them, and every one of them still
    resolved -- a line number is never *wrong*, it is only about a different line than it was. The
    numbers were correct each time the builder ran, which is exactly why the drift looked harmless.
    Code cites therefore anchor on the definition holding the line -- a def, class or module-level
    assignment; where the line is a bare statement no symbol covers, or the name occurs twice, the
    number stays, because a wrong anchor is worse than a moving one.
    """
    module = _coverage_module()
    root = tmp_path / "clone"
    scripts = root / "scripts"
    scripts.mkdir(parents=True)
    original = module.REPO_ROOT
    module.REPO_ROOT = root
    source = ('"""Builder docstring."""\n'
              'CONST = 1\n'
              'raise SystemExit("boot")\n'
              'def adjudicate(kind):\n'
              '    UNREGISTERED_TARGET_PATH_PRESENT = kind\n'
              '    return UNREGISTERED_TARGET_PATH_PRESENT\n')
    try:
        (scripts / "builder.py").write_text(source, encoding="utf-8")
        scanned = module.AUTHORITY_SCANNED
        module.AUTHORITY_SCANNED = dict(scanned, self=scripts / "builder.py")
        try:
            cite = module._line_of("self", "UNREGISTERED_TARGET_PATH_PRESENT = kind")
            assert cite == "scripts/builder.py::adjudicate", cite
            assert module.resolve_authority_cite(cite) == (True, "symbol adjudicate")
            # 200 lines above the cited text: the anchor must not move
            (scripts / "builder.py").write_text(
                "".join("# pad %d\n" % i for i in range(200)) + source, encoding="utf-8")
            # all three caches are per-run by design (the builder reads each authority once); a test
            # that rewrites the file has to reset them, or it would be asserting on a stale snapshot
            module._LINE_CACHE.clear()
            module._SYMBOL_CACHE.clear()
            module._PROSE_CACHE.clear()
            assert module._line_of("self", "UNREGISTERED_TARGET_PATH_PRESENT = kind") == cite, (
                "the anchor still moved with the line count")
            assert module.resolve_authority_cite(cite)[0] is True
            # a module-level assignment is its own definition, so it anchors too
            assert module._line_of("self", "CONST = 1") == "scripts/builder.py::CONST"
            # a module-level statement no symbol covers keeps the number -- and that number is
            # now 200 lines further down than the file it was written against, which is the whole
            # reason the symbol form exists
            number = module._line_of("self", 'raise SystemExit("boot")')
            assert number == "scripts/builder.py:203", number
            assert module.resolve_authority_cite(number)[0] is True
            # a name defined twice cannot be an anchor -- it would not say which one
            (scripts / "twin.py").write_text("def dup():\n    return 1\n\n\ndef dup():\n    return 2\n",
                                             encoding="utf-8")
            module.AUTHORITY_SCANNED = dict(scanned, self=scripts / "twin.py")
            assert module._line_of("self", "return 2") == "scripts/twin.py:6", (
                "an ambiguous symbol name was anchored anyway: %s"
                % module._line_of("self", "return 2"))
            # and the resolver refuses both a missing name and a file that is not Python
            assert module.resolve_authority_cite("scripts/builder.py::nowhere")[0] is False
            assert module.resolve_authority_cite("scripts/twin.py::dup")[0] is False
        finally:
            module.AUTHORITY_SCANNED = scanned
    finally:
        module.REPO_ROOT = original


def test_a_code_needle_mentioned_in_prose_above_the_statement_cites_the_statement(tmp_path):
    """A fragment lookup for code takes the first line that *is* code -- and prose hides in four places.

    32 rows of the two registers cited line 23 of ``build_source_coverage.py``, a sentence of its own
    module docstring, because the needle is introduced in prose before it is returned in code and the
    lookup stopped at the earliest line containing it. Fixing that to "the first line a symbol spans"
    then produced ``::_line_of`` for the same needle: a docstring *inside* a function is spanned by
    that function, so it is prose that has moved inside a definition. A comment is the third way, and
    a module-level statement that no definition spans is the fourth -- it is code, but it has no
    address to name, so it must not win over a line that does. All four are planted in one synthetic
    file here: drop any one exclusion and the cite names a different place, which is what makes each
    of them a guard rather than decoration.
    """
    module = _coverage_module()
    root = tmp_path / "clone"
    scripts = root / "scripts"
    scripts.mkdir(parents=True)
    original = module.REPO_ROOT
    module.REPO_ROOT = root
    try:
        (scripts / "ladder.py").write_text(
            '"""模块说明里提到 NEEDLE_TOKEN 一次。\n'
            '仅出现在文档字符串里的短语。\n'
            '"""\n'
            'print("NEEDLE_TOKEN")\n'
            'def documented():\n'
            '    """函数文档字符串又提到 NEEDLE_TOKEN。\n'
            '    """\n'
            '    return 1\n'
            '\n'
            'def commented():\n'
            '    # 注释里也提到 NEEDLE_TOKEN\n'
            '    return 2\n'
            '\n'
            'def produces():\n'
            '    return ("NEEDLE_TOKEN", "value")\n', encoding="utf-8")
        scanned = module.AUTHORITY_SCANNED
        module.AUTHORITY_SCANNED = dict(scanned, self=scripts / "ladder.py")
        try:
            cite = module._line_of("self", "NEEDLE_TOKEN")
            assert cite == "scripts/ladder.py::produces", cite
            assert module.resolve_authority_cite(cite) == (True, "symbol produces")
            # a needle that exists only in prose keeps the number rather than being dragged to a def:
            # line 2 is inside the module docstring, which no symbol spans
            prose = module._line_of("self", "仅出现在文档字符串里的短语。")
            assert prose == "scripts/ladder.py:2", prose
            assert module.resolve_authority_cite(prose)[0] is True
            # a needle that is nowhere in the file is refused, not pointed at the nearest neighbour
            missing = module._line_of("self", "NEVER_WRITTEN_ANYWHERE")
            assert missing.endswith("AUTHORITY_NOT_FOUND"), missing
            assert module.resolve_authority_cite(missing)[0] is False
        finally:
            module.AUTHORITY_SCANNED = scanned
    finally:
        module.REPO_ROOT = original

def test_coverage_register_accounts_for_every_source_file(tmp_path, monkeypatch):
    """The enumerated population includes the checkout and ledger-only paths."""
    module = _coverage_module()
    repo = tmp_path / "source"
    repo.mkdir()
    subprocess.run(["git", "init", "-q", str(repo)], check=True)
    (repo / "present.md").write_text("working-tree file", encoding="utf-8")
    (repo / "node_modules").mkdir()
    (repo / "node_modules/cache.js").write_text("dependency", encoding="utf-8")
    target = tmp_path / "target"
    target.mkdir()
    (target / "preserved.md").write_bytes(b"ledger-only data")
    monkeypatch.setattr(module, "REPO_ROOT", target)
    ledger = {"branch-only.md": {"repo": "work", "target_rel": "preserved.md",
                                "sha256": hashlib.sha256(b"ledger-only data").hexdigest()}}
    document = module.build("work", repo, {}, {}, {}, {"reachable": ["backend.py"]}, ledger)
    assert {row["path"] for row in document["rows"]} == {"present.md", "branch-only.md"}
    assert document["enumerated_files"] == document["ledger_only_files"] == 1
    assert document["reconciles"] and sum(document["class_counts"].values()) == 2


def test_coverage_register_leaves_no_row_undecided(tmp_path, monkeypatch):
    """A named decision covers the assessed bytes, and byte drift reopens the decision."""
    module = _coverage_module()
    relative = "sample_component.py"
    path = tmp_path / relative
    path.write_bytes(b"def sample(): return 1\n")
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    monkeypatch.setattr(module, "owner_decisions", lambda: [{
        "repo": "work", "path": relative, "source_sha256": digest,
        "decided_by": "fixture reviewer", "category": "UNREGISTERED_DEV_TOOLING",
        "authority": "fixture authority", "reason": "one local diagnostic",
    }])
    applied = module.adjudicate_unregistered("work", tmp_path, relative, {}, digest)
    assert applied[:2] == ("UNREGISTERED_DEV_TOOLING", "fixture authority")
    assert "one local diagnostic" in applied[2]
    path.write_bytes(b"def sample(): return 2\n")
    revised = hashlib.sha256(path.read_bytes()).hexdigest()
    pending = module.adjudicate_unregistered("work", tmp_path, relative, {}, revised)
    assert pending[0] == "OWNER_DECISION_PENDING"
    assert revised[:12] in pending[2] and digest[:12] not in pending[2]


@pytest.fixture
def archive_cases(tmp_path, monkeypatch):
    module = _coverage_module()
    monkeypatch.setattr(module, "REPO_ROOT", tmp_path)
    outside = tmp_path / "external"
    outside.mkdir()
    monkeypatch.setattr(module, "UNIFIED_ARCHIVE_ROOT", outside)
    data = b"sample archived item"
    digest = hashlib.sha256(data).hexdigest()
    (tmp_path / "preserved.txt").write_bytes(data)
    (outside / "outside.txt").write_bytes(data)
    population = [
        ("one", "COPIED", "preserved.txt", "", "", "", "ARCHIVED_IN_REPO"),
        ("two", "DUPLICATED", "", "preserved.txt", "", "", "ARCHIVED_IN_REPO"),
        ("three", "LINKED_IN_REPO", "", "", "", "", "ALREADY_IN_REPO_LINKED"),
        ("four", "LINKED_ARCHIVE", "", "", "outside.txt", "", "ARCHIVED_ELSEWHERE_LINKED"),
        ("five", "EXCLUDED_BY_OWNER_RULE", "", "", "", "缓存与构建", "EXCLUDED_BY_OWNER_RULE"),
        ("six", "EXCLUDED_BY_OWNER_RULE", "", "", "", "截图照片", "EXCLUDED_BY_OWNER_RULE"),
    ]
    ledger = {("work", path): dict(action=action, sha256=digest, target_rel=target,
                                  alias_of=alias, linked_location=link, reason=reason)
              for path, action, target, alias, link, reason, expected in population}
    monkeypatch.setattr(module, "archive_ledger", lambda: (
        ledger, dict(collections.Counter(value["action"] for value in ledger.values()))))
    documents = {"work": {"rows": [{"path": path, "source_sha256": digest}
                                   for path, *_rest in population]},
                 "design": {"rows": []}}
    copied = {"work:three": [{"target": "preserved.txt", "sha256_target": digest}]}
    return module, documents, copied, ledger, {row[0]: row[-1] for row in population}


def test_archive_disposition_enumeration_equals_every_published_value(archive_cases):
    module, documents, copied, _ledger, expected = archive_cases
    module.attach_archive_dispositions(documents, copied)
    rows = documents["work"]["rows"]
    assert {row["path"]: row["archive_disposition"] for row in rows} == expected
    assert set(expected.values()) == set(module.ARCHIVE_DISPOSITIONS)
    assert module.archive_vocabulary_findings(rows) == []
    assert all(row["archive_evidence"] for row in rows)


def test_archive_dispositions_are_recomputed_from_the_ledger_not_remembered(archive_cases):
    module, documents, copied, ledger, expected = archive_cases
    summary = module.attach_archive_dispositions(documents, copied)
    assert summary["counts_by_repo"]["work"] == dict(collections.Counter(expected.values()))
    assert summary["excluded_by_family"] == {"缓存与构建": 1, "截图照片": 1}
    assert summary["in_repo_objects_byte_verified"] == 3
    assert summary["unified_archive_objects_byte_verified"] == 1
    ledger[("work", "one")]["action"] = "FAILED"
    with pytest.raises(SystemExit, match="ARCHIVE_ACTION_NOT_PUBLISHABLE"):
        module.attach_archive_dispositions(documents, copied)


def test_the_archive_disposition_guard_can_actually_fail(tmp_path, monkeypatch):
    """Test every historical verifier decision against a self-contained registry."""
    module = _coverage_module()
    monkeypatch.setattr(module, "REPO_ROOT", tmp_path)
    (tmp_path / "present.txt").write_text("file covered by the registry", encoding="utf-8")
    locations = dict.fromkeys(module.IN_REPO_ARCHIVE_LABELS, "present.txt")
    locations["ARCHIVED_ELSEWHERE_LINKED"] = "recorded external location"
    rows = [{"path": f"source-{index}.txt", "archive_disposition": label,
             "archive_target": locations.get(label, "")}
            for index, label in enumerate(module.ARCHIVE_DISPOSITIONS)]
    assert module.archive_vocabulary_findings(rows) == []

    def planted(mutate):
        copy = [dict(row) for row in rows]
        mutate(copy)
        # 写进临时副本再读回来：守卫检查的是寄存器文件，不是内存里的字典
        out = tmp_path / "source-coverage-work-planted.csv"
        with out.open("w", encoding="utf-8-sig", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=list(rows[0].keys()))
            writer.writeheader()
            writer.writerows(copy)
        with out.open(encoding="utf-8-sig", newline="") as handle:
            return module.archive_vocabulary_findings(list(csv.DictReader(handle)))

    def make_bogus(document):
        document[0]["archive_disposition"] = "ARCHIVED_IN_REPO_BUT_NOT_REALLY"
    findings = planted(make_bogus)
    assert any("ARCHIVED_IN_REPO_BUT_NOT_REALLY" in text for text in findings), findings

    def make_blank(document):
        document[0]["archive_disposition"] = ""
    findings = planted(make_blank)
    assert any("空值" in text for text in findings), findings

    def make_ghost(document):
        for row in document:
            if row["archive_disposition"] in module.IN_REPO_ARCHIVE_LABELS:
                row["archive_target"] = "nowhere.svg"
                break
    findings = planted(make_ghost)
    assert any("命名的仓内位置不在树上" in text for text in findings), findings

    def name_a_location(document):
        for row in document:
            if row["archive_disposition"] == "EXCLUDED_BY_OWNER_RULE":
                row["archive_target"] = "should-not-exist"
                break
    findings = planted(name_a_location)
    assert any("排除行不应命名位置" in text for text in findings), findings

    def drop_a_value(document):
        for row in document:
            if row["archive_disposition"] == "ARCHIVED_ELSEWHERE_LINKED":
                row["archive_disposition"] = "ARCHIVED_IN_REPO"
    findings = planted(drop_a_value)
    assert any("失效的枚举项" in text and "ARCHIVED_ELSEWHERE_LINKED" in text
               for text in findings), findings


def test_f01_register_separates_wired_from_merely_present():
    """An existing script may still have no reachable runtime importer."""
    import build_f01_disposition as f01

    graph = f01.build_runtime_import_graph()
    wired = "domains/work/orchestration/collectors.py"
    unwired = "domains/work/orchestration/git_collector.py"
    assert (TARGET_ROOT / wired).is_file() and (TARGET_ROOT / unwired).is_file()
    consumers = f01.graph_consumers(wired, graph)
    assert consumers and set(consumers) <= set(graph["reachable"]), consumers
    category, target, reason, importers = f01.classify("git_collector.py", TARGET_ROOT, graph)
    assert (category, target, importers) == ("MIGRATED_PRESENT_UNWIRED", unwired, "")
    assert "没有找到任何 importer" in reason


def test_coverage_gap_rows_match_the_f01_register(tmp_path):
    """A sample registered module gets its classification from the current import graph."""
    module = _coverage_module()
    target = "domains/work/orchestration/git_collector.py"
    graph = module.f01.build_runtime_import_graph()
    relative = "git_collector.py"
    (tmp_path / relative).write_bytes(b"def fixture(): return None\n")
    key = "work:" + relative
    module.F01_GRAPH = graph
    row = module._uncopied_row("work", tmp_path, relative, key, {key: {"来源键": key}}, {})
    assert row["class"] == "REGISTERED_GAP"
    assert row["disposition"] == "MIGRATED_PRESENT_UNWIRED"
    assert row["disposition_target"] == target and row["gap_id"] == key
    assert not module.f01.graph_consumers(target, graph)


def test_registered_non_python_gaps_state_where_the_file_actually_is(tmp_path):
    """An uncopied sample config may have a same-byte or changed target."""
    module = _coverage_module()
    for relative in ("config/adapter-registry.json", "config/capability-matrix.json"):
        actual = (TARGET_ROOT / relative).read_bytes()
        origin = tmp_path / relative
        origin.parent.mkdir(parents=True, exist_ok=True)
        origin.write_bytes(actual)
        same = module.f01.already_in_target(relative, tmp_path)
        assert same[:2] == ("PRESENT_IN_TARGET", relative)
        origin.write_bytes(actual + b"\n ")
        differs = module.f01.already_in_target(relative, tmp_path)
        assert differs[:2] == ("PRESENT_IN_TARGET_DIFFERS", relative)


def test_duplicate_candidates_are_recomputable_and_deferrals_carry_a_reason():
    """Retired cross-repository indexes stay removed; current deferrals remain explicit."""
    for name in ("duplicate-candidates.json", "sources.json"):
        assert not (TARGET_ROOT / "migration" / name).exists(), name

    rows = [line for line in (TARGET_ROOT / "migration" / "deferred-register.md")
            .read_text(encoding="utf-8").splitlines() if line.startswith("| D-")]
    assert len(rows) >= 13, len(rows)
    for line in rows:
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        assert len(cells) == 10, cells
        identifier, kept, gap, priority = cells[0], cells[3], cells[4], cells[5]
        assert identifier.startswith("D-"), cells
        assert kept and kept not in {"—", "-"}, ("延期必须写明保留的实现/合同/入口", cells)
        assert gap and priority, ("延期必须有差距与分期", cells)
    excluded = [line for line in rows if "排除" in line]
    assert excluded, "the owner's explicit exclusions must be recorded as exclusions"
    for line in excluded:
        assert "手机" in line or "字库" in line or "素材" in line or "企业" in line, line


def test_host_bridge_script_is_reachable_where_the_adapter_probes():
    """F06 packaging gap, closed on the packaged path rather than by moving code."""
    from design_lab.adapters import photoshop_com
    assert photoshop_com._bridge() == BRIDGE_PACKAGED.read_bytes()
    assert BRIDGE_PACKAGED.read_bytes() == BRIDGE_SOURCE_OF_TRUTH.read_bytes(), \
        "the packaged copy has drifted from the source of truth"


def test_control_plane_parses_yaml_now_that_the_dependency_is_present():
    """The one real import the project venv lacked, and the behaviour it gated."""
    from domains.work.control import control_service
    resolved, state = control_service._field_presence("adapter:\n  verb: save\n", "adapter.verb")
    assert state == "KEY_PATH_RESOLVES" and resolved is True, (resolved, state)
    missing, state_missing = control_service._field_presence("adapter:\n  other: 1\n",
                                                            "adapter.verb")
    assert state_missing == "KEY_PATH_RESOLVES" and missing is False, (missing, state_missing)
    not_mapping, state_bad = control_service._field_presence("- a\n- b\n", "adapter.verb")
    assert (not_mapping, state_bad) == (None, "DOCUMENT_NOT_A_MAPPING")
    absent, state_absent = control_service._field_presence(None, "adapter.verb")
    assert (absent, state_absent) == (None, "FILE_ABSENT")


#: pip subcommands that can reach an index, and therefore must be pinned offline.
PIP_NETWORK_SUBCOMMANDS = {"wheel", "install", "download", "index", "search"}
#: pip invocations that are read-only by construction. Listed explicitly so the
#: test does not quietly widen "every pip line" to lines that cannot carry the
#: switches (``pip config list`` is recorded without ``--isolated`` on purpose —
#: ``--isolated`` is what suppresses the config it is there to read).
PIP_READ_ONLY_SUBCOMMANDS = {"config", "--version"}


def _pip_subcommand(command: list[str]) -> str:
    after = command[command.index("pip") + 1:]
    for token in after:
        if not token.startswith("-"):
            return token
        if token == "--version":
            return token
    return ""


def test_local_dependency_step_is_recorded_and_reversible():
    """The declared YAML dependency works from the project's own interpreter."""
    import tomllib

    with (TARGET_ROOT / "pyproject.toml").open("rb") as stream:
        requirements = tomllib.load(stream)["project"]["dependencies"]
    assert any(requirement.startswith("PyYAML") for requirement in requirements), requirements
    command = ("import json, pathlib, sys, yaml; "
               "print(json.dumps({'parsed': yaml.safe_load('enabled: true'), "
               "'dependency': yaml.__file__, 'environment': sys.prefix}))")
    run = subprocess.run([VENV_PYTHON, "-I", "-B", "-X", "utf8", "-c", command],
                         cwd=TARGET_ROOT, capture_output=True, text=True, encoding="utf-8",
                         timeout=30, check=False)
    assert run.returncode == 0, run.stderr
    result = json.loads(run.stdout)
    assert result["parsed"] == {"enabled": True}
    assert Path(result["dependency"]).resolve().is_relative_to(Path(result["environment"]).resolve())


def test_offline_install_pip_command_lines_are_actually_offline():
    """``network_used: false`` is not evidence; the pip argv is.

    Every recorded pip line is re-read from the build reports and checked for the
    two switches that make an index unreachable. A line that runs a
    network-capable subcommand without them, or a network-capable subcommand that
    is not in the declared set, fails here even if the report's own summary says
    the run was offline.
    """
    import importlib.util

    reports = sorted((TARGET_ROOT / ".project-local" / "build").glob("*/build-report.json"))
    spec = importlib.util.spec_from_file_location(
        "offline_install_under_test", TARGET_ROOT / "scripts" / "build_offline_install.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    assert "--isolated" in module.PIP_GLOBAL, module.PIP_GLOBAL
    assert module.PIP_OFFLINE == ["--no-index"], module.PIP_OFFLINE

    for action in ("wheel", "install"):
        command = module.offline_pip_command(Path(VENV_PYTHON), action, "local-input")
        assert _pip_subcommand(command) == action
        assert {"--no-index", "--isolated", "--no-deps", "--no-build-isolation"} <= set(command)
    with pytest.raises(ValueError, match="unsupported offline pip action"):
        module.offline_pip_command(Path(VENV_PYTHON), "download", "local-input")

    seen = 0
    for report in reports:
        document = json.loads(report.read_text(encoding="utf-8"))
        steps = document.get("steps") or []
        assert steps, report
        for step in steps:
            command = step["command"]
            if "pip" not in command:
                continue
            seen += 1
            subcommand = _pip_subcommand(command)
            assert subcommand in (PIP_NETWORK_SUBCOMMANDS | PIP_READ_ONLY_SUBCOMMANDS), \
                (report, command)
            if subcommand in PIP_NETWORK_SUBCOMMANDS:
                assert "--no-index" in command, (report, command)
                assert "--isolated" in command, (report, command)
                assert "--no-deps" in command, (report, command)
                assert "download" not in command, (report, command)
            else:
                assert subcommand in PIP_READ_ONLY_SUBCOMMANDS, (report, command)
    assert seen >= len(reports), (seen, len(reports))
    # the report's own offline summary must agree with the argv it recorded
    for report in reports:
        document = json.loads(report.read_text(encoding="utf-8"))
        if "network_used" in document:
            assert document["network_used"] is False, document["network_used"]


def _push_authorization_head(path: Path) -> str:
    """The commit a recorded push authorization binds, or "" when the record does not name one.

    Read here rather than inferred from the hook's own output: the guard's prose and the guard's
    verdict must not be the same string, or this comparison proves nothing.
    """
    try:
        return str(json.loads(path.read_bytes().decode("utf-8-sig")).get("head_commit") or "")
    except (ValueError, OSError):
        return ""


def _first_usable_posix_shell(candidates):
    """A PATH shim is not a shell until it actually executes a shell command."""
    for candidate in candidates:
        if not candidate:
            continue
        try:
            probe = subprocess.run([str(candidate), "-c", "printf awl_shell_ok"],
                                   capture_output=True, text=True, encoding="utf-8",
                                   errors="replace", timeout=10)
        except (OSError, subprocess.TimeoutExpired):
            continue
        if probe.returncode == 0 and probe.stdout == "awl_shell_ok":
            return str(candidate)
    return None


def _git_or_path_shell():
    import shutil

    candidates = []
    if os.name == "nt":
        git = subprocess.run(["git", "--exec-path"], cwd=str(TARGET_ROOT),
                             capture_output=True, text=True, encoding="utf-8", errors="replace")
        if git.returncode == 0 and git.stdout.strip():
            git_root = Path(git.stdout.strip()).parents[2]
            candidates.append(git_root / "usr" / "bin" / "sh.exe")
    candidates.extend((shutil.which("sh"), shutil.which("bash")))
    return _first_usable_posix_shell(candidates)


def test_shell_selection_rejects_a_non_shell_before_using_a_real_shell():
    shell = _git_or_path_shell()
    assert shell, "no executable POSIX shell available for the hook probe"
    assert _first_usable_posix_shell([sys.executable, shell]) == shell
    assert _first_usable_posix_shell([sys.executable]) is None


def test_coverage_explains_the_attested_design_rework():
    import migrate_sources

    target = "domains/design/design_lab/runtime/asset_store.py"
    manifest = json.loads((TARGET_ROOT / "migration/copies.json").read_text(encoding="utf-8"))
    rows = [record for group in manifest["copies"] for record in group["records"]
            if record["target"] == target]
    assert len(rows) == 1, rows
    expected_hash, size, _delta, reason = migrate_sources.DECLARED_REWORK[target]
    target_path = TARGET_ROOT / target
    assert hashlib.sha256(target_path.read_bytes()).hexdigest() == expected_hash
    assert target_path.stat().st_size == size
    row = _coverage_module()._copied_row("design", TARGET_ROOT, target, "asset-store",
                                        rows[0], {}, {})
    assert reason in row["reason"], row


def test_pre_push_guard_is_present_and_blocking(tmp_path):
    """A00「不推送不发布」has to be an assertion that can fail, not a sentence in a doc.

    The hook is a mistype-guard, not network isolation. The first-upload round the owner
    authorised moved it out and back by digest without using ``--no-verify``, so this pins
    the three facts that make that exception auditable: the guard is still there, still
    wired at the default path, and still refuses when actually invoked — locally, with a
    dummy ref line on stdin, never a real push.
    """
    import shutil

    hook = TARGET_ROOT / ".git" / "hooks" / "pre-push"
    assert hook.is_file(), "pre-push guard is gone; the mistype-guard was supposed to survive"
    body = hook.read_text(encoding="utf-8", errors="replace")
    assert body.startswith("#!"), body[:40]
    assert "exit 1" in body, body[:200]

    moved = subprocess.run(["git", "config", "--get", "core.hooksPath"], cwd=str(TARGET_ROOT),
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
    assert moved.stdout.strip() == "", ("core.hooksPath points away from .git/hooks: "
                                        + moved.stdout)

    shell = _git_or_path_shell()
    assert shell, "no POSIX shell available to invoke the hook locally"
    hook_env = os.environ.copy()
    if os.name == "nt":
        # Git for Windows exposes its POSIX utilities when it starts a hook itself.
        hook_env["PATH"] = str(Path(shell).parent) + os.pathsep + hook_env.get("PATH", "")

    # The refusal is proven in a scratch repository, not here. Invoked against this checkout the
    # guard consults `.project-local/push-authorization-*.json`, and once the owner has authorised
    # a push that file names a head -- so this node used to go red for the unrelated reason that
    # HEAD had advanced onto the commit the previous round pushed. A guard that lets an authorised
    # push through is correct, and a test that cannot say so is a test whose verdict is an accident
    # of machine state.
    (tmp_path / "a.txt").write_text("one tracked file so the tree is not empty\n", encoding="utf-8")
    subprocess.run(["git", "init", "-q", str(tmp_path)], check=True, capture_output=True)
    hooks = tmp_path / ".git" / "hooks"
    hooks.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(str(hook), str(hooks / "pre-push"))
    subprocess.run(["git", "add", "a.txt"], cwd=str(tmp_path), check=True, capture_output=True)
    subprocess.run(["git", "-c", "user.email=t@example.invalid", "-c", "user.name=probe",
                    "commit", "-q", "-m", "probe"], cwd=str(tmp_path), check=True,
                   capture_output=True)
    refused = subprocess.run([shell, str(tmp_path / ".git" / "hooks" / "pre-push"),
                              "origin", "git@example.invalid:nowhere.git"],
                             input="refs/heads/probe " + "0" * 40 + " refs/heads/probe "
                                   + "1" * 40 + "\n",
                             capture_output=True, text=True, encoding="utf-8", errors="replace",
                             cwd=str(tmp_path), env=hook_env, timeout=120)
    combined = (refused.stdout or "") + (refused.stderr or "")
    assert refused.returncode != 0, ("the guard pushed with no authorization on disk", combined)
    assert "BLOCKED" in combined, combined
    assert "head_commit" in combined and "授权" in combined, (
        "the guard refused for some reason other than the missing authorization, so the "
        "refusal path this node is about is not the one being exercised: " + combined[-400:])

    probe = subprocess.run([shell, str(hook), "origin", "git@example.invalid:nowhere.git"],
                           input="refs/heads/probe " + "0" * 40 + " refs/heads/probe "
                                + "1" * 40 + "\n",
                           capture_output=True, text=True, encoding="utf-8", errors="replace",
                           cwd=str(TARGET_ROOT), env=hook_env, timeout=120)
    head = subprocess.run(["git", "rev-parse", "HEAD"], cwd=str(TARGET_ROOT),
                          capture_output=True, text=True, encoding="utf-8").stdout.strip()
    # read the authorization records here instead of trusting the hook's own prose, so the two
    # sides of this comparison are not the same value printed twice
    authorised = [path.name for path in (TARGET_ROOT / ".project-local").glob(
        "push-authorization-*.json")
        if _push_authorization_head(path) == head]
    if authorised:
        assert probe.returncode == 0, (
            "an authorization naming this head exists (%s) but the guard still refused: %s"
            % (authorised, (probe.stdout + probe.stderr)[-400:]))
    else:
        assert probe.returncode != 0, (
            "no authorization names this head and yet the guard let the push through: "
            + probe.stdout + probe.stderr)
    # v2 of the guard refuses for a *reason the owner can satisfy*, not a blanket no: it demands a
    # recorded authorization whose head_commit equals the head being pushed, and it runs the tracked
    # public-surface checker. Both facts are pinned so the guard cannot be quietly gutted later.
    assert "push-authorization" in body, "guard no longer requires a recorded push authorization"
    assert "check_public_hazards.py" in body, "guard no longer runs the tracked credential checker"
    executed = [line for line in body.splitlines() if not line.strip().startswith("#")]
    assert not any("--no-verify" in line for line in executed), (
        "the guard may mention --no-verify in a comment, but must not run it")


def test_aws_temporary_key_shape_is_caught_and_a_bad_checksum_does_not_waive_it():
    """GitHub 报的是 `ASIA…`，而这个族从来不在我们的扫描清单里——把它钉死。

    两条性质都直接调扫描器自己的函数：临时会话密钥（`ASIA`）与 CloudFront 密钥对 id（`APKA`）必须是命中；
    而校验和不匹配不得把命中降级成"没事"——正是那套降级逻辑造成了四条告警之下的"0 处活体"自信结论。
    夹具本身也断言：种下去的 body 必须是 16 位。第一版这里种了 21 位，于是"检测失败"其实是夹具错。
    """
    import importlib.util

    spec = importlib.util.spec_from_file_location(
        "hazards_under_test", TARGET_ROOT / "scripts" / "check_public_hazards.py")
    haz = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(haz)

    planted = {"ASIA": "ABCDEFGHJKLMNPQR", "APKA": "ABCDEFGHIJKLMNOP",
               "AKIA": "ABCDEFGHIJKLMNOP"}
    for prefix, body_text in planted.items():
        assert len(body_text) == 16, "夹具得是 16 位，否则测的是拼写不是检测"
        value = prefix + body_text
        hits = list(haz.FAMILIES["aws-key-id"].finditer(
            "X-Amz-Credential=%s/20260307/us-east-1" % value))
        assert hits, "%s 形态没被抓到：族清单又漏了" % prefix
        assert hits[0].group(1) == prefix
    assert haz.structure_note("AKIA", "ABCDEFGHIJKLMNOP") == "crc-mismatch", "校验和计算本身要能给出信息"
    assert "AKIAABCDEFGHIJKLMNOP" in {v.upper() for v in haz.CANONICAL_EXAMPLES}
    assert haz.SHORTHAND.match("x" * 20) and not haz.SHORTHAND.match("ABCDEFGHJKLMNPQR")
    assert haz.EXAMPLE_LITERAL.match("your_token_here_xxxx")
    assert not haz.EXAMPLE_LITERAL.match("ABCDEFGHJKLMNPQR"), "随机形状不得被示例规则放过"


def test_a_credential_quarantine_that_left_the_bytes_in_repo_is_a_finding(tmp_path):
    """具名处置必须付出代价：说"已隔离"却把字节留在公开面里，就是第二条假绿。"""
    import importlib.util

    spec = importlib.util.spec_from_file_location(
        "checker_under_test", TARGET_ROOT / "scripts" / "check_project_current.py")
    checker = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(checker)
    assert "QUARANTINED_CREDENTIALS" in checker.ADMITTED_DISPOSITIONS

    sha = "0" * 64
    rows = [{"sha256": sha, "action": "QUARANTINED_CREDENTIALS", "reason": "写明的理由",
             "target_rel": "x", "bytes": "14"}]
    (tmp_path / (sha + ".json")).write_text("still published", encoding="utf-8")
    assert checker.credential_quarantine_findings(rows, tmp_path, root=tmp_path) == [
        "QUARANTINE_NOT_ACTUAL " + sha[:12]]

    (tmp_path / (sha + ".json")).unlink()
    assert checker.credential_quarantine_findings(rows, tmp_path, root=tmp_path) == []
    rows[0]["reason"] = ""
    assert checker.credential_quarantine_findings(rows, tmp_path, root=tmp_path) == [
        "QUARANTINE_REASON_MISSING " + sha[:12]]


def test_every_adobe_host_bridge_is_packaged_and_byte_identical():
    """Each adapter probes ``design_lab/resources/adobe/<name>`` FIRST, so that copy is
    the product surface — and it must be the source repository's own bytes, not a
    hand-copied look-alike.

    This started as a Photoshop-only guard. The Illustrator bridge was absent from the
    packaged layout and from the migration rules, which made ILLUSTRATOR_BRIDGE_MISSING
    reachable for the wrong reason; both are now declared in ``FILE_COPIES``, so the pair
    is asserted together to keep the second one from drifting back out.
    """
    cases = [
        ("photoshop",
         TARGET_ROOT / "domains/design/design_lab/resources/adobe/photoshop-native-assemble.jsx",
         "31b05500e54520da566a3b95bec8793bc21e0857c760f7aa04b4e14a3e115828"),
        ("illustrator",
         TARGET_ROOT / "domains/design/design_lab/resources/adobe/reconstruction-assemble.jsx",
         "4a6369fa5a5bb2d631d1a996ecdceac73eb2ba30653a8bb34d837a7a50cf2fc2"),
    ]
    # Copied-byte digests were independently checked against the retired source coverage.
    for label, packaged, expected in cases:
        assert packaged.is_file(), label
        assert hashlib.sha256(packaged.read_bytes()).hexdigest() == expected, label

    # the adapters must resolve exactly their own packaged path, in source layout
    sys.path.insert(0, str(TARGET_ROOT / "domains" / "design"))
    try:
        from design_lab.adapters import illustrator_com, photoshop_com
    except ImportError as exc:  # pragma: no cover - install layout is asserted elsewhere
        pytest.fail("adapters unimportable in this layout: " + str(exc))
    assert b"illustrator" in illustrator_com._bridge().lower()
    assert photoshop_com is not None


STAMPED_REGISTERS = ("config/blocker-register.json", "migration/deferral-register.json",
                     "config/isolated-install-verdict.json", "migration/api-contract-check.json")


def test_the_shared_stamp_rule_keeps_a_stamp_only_when_the_payload_is_unchanged(tmp_path):
    """`scripts/published_stamp.py` is the single rule behind four tracked registers.

    Three cases, because each is a different way to be wrong: an identical payload must come back
    with the moment already on disk (otherwise a no-op rebuild moves the audited candidate digest);
    a payload whose content changed must take the new moment (otherwise a real edit hides behind an
    old timestamp); and a missing or unparseable file must fall through to a fresh stamp instead of
    declaring equality -- a rule that "kept" a stamp it could not read would pin a stale moment to
    changed bytes and look like stability.
    """
    import importlib.util as _importlib

    spec = _importlib.spec_from_file_location(
        "published_stamp_v14", str(TARGET_ROOT / "scripts" / "published_stamp.py"))
    module = _importlib.module_from_spec(spec)
    spec.loader.exec_module(module)
    keep = module.keeping_the_recorded_stamp

    path = tmp_path / "register.json"
    path.write_text(json.dumps({"generated_at": "T0", "rows": [1, 2]}, ensure_ascii=False),
                    encoding="utf-8")
    same = keep(path, {"generated_at": "T1", "rows": [1, 2]})
    assert same["generated_at"] == "T0", same
    changed = keep(path, {"generated_at": "T1", "rows": [1, 2, 3]})
    assert changed["generated_at"] == "T1", changed
    key_order = keep(path, {"rows": [1, 2], "generated_at": "T1"})
    assert key_order["generated_at"] == "T0", key_order

    absent = tmp_path / "nowhere.json"
    assert keep(absent, {"generated_at": "T1", "rows": []})["generated_at"] == "T1"
    corrupt = tmp_path / "corrupt.json"
    corrupt.write_text("{not json", encoding="utf-8")
    assert keep(corrupt, {"generated_at": "T1", "rows": []})["generated_at"] == "T1"


def test_every_stamped_register_in_git_carries_a_parseable_stamp_field():
    """The registers the rule governs are named here, not remembered.

    If one of them stops being JSON with a ``generated_at``, the shared rule silently does nothing
    for it and that file goes back to moving the digest on every build -- so the population is read
    from the list and each member is checked for the shape the rule requires.
    """
    for relative in STAMPED_REGISTERS:
        path = TARGET_ROOT / relative
        assert path.is_file(), relative
        document = json.loads(path.read_text(encoding="utf-8-sig"))
        assert isinstance(document, dict) and "generated_at" in document, relative
        assert document["generated_at"], relative


def test_no_register_carries_a_doubled_line_ending():
    """``write_text`` without ``newline=""`` translates every \\n into \\r\\n, so a CSV that
    already ended rows with \\r\\n comes out as \\r\\r\\n: one phantom empty row per record.

    DictReader skips empty rows silently, so row counts, status histograms and every
    downstream test stayed green while two shipped registers were byte-malformed. This
    guard reads raw bytes because no text-mode reader can see the defect.
    """
    offenders = {}
    for path in sorted((TARGET_ROOT / "migration").rglob("*.csv")):
        blob = path.read_bytes()
        doubled = blob.count(b"\r\r\n")
        if doubled:
            offenders[path.name] = doubled
    assert offenders == {}, ("registers with doubled line endings (phantom empty rows): "
                             + str(offenders))


def test_coverage_row_identity_is_the_pair_and_the_extra_rows_are_the_fan_out():
    """Row count > path count is a property of the register, not a miscount.

    DESIGN emits more rows than it has source files because some files were copied to more
    than one destination and each destination is judged on its own. Nothing checked that:
    a reader comparing the register against the source inventory saw two different numbers
    and no reason, and a genuine accidental duplicate would have hidden inside the same
    difference. So the pair is pinned as the row key, the surplus is recomputed from the
    register's own per-path destination sets (no count is quoted in this docstring -- a
    remembered number here went stale the moment a real migration added one destination),
    no register row may invent a destination the
    copy manifest does not record, and every named destination must be a file in this tree.

    The last half of this test is the two-reading gap the 2026-10-31 sweep found: the copy
    engine walks directories while the registers use ``git ls-files``. The files that exist
    only in the walk are ones the *source repository itself* ignores -- 253 node_modules
    entries and DESIGN-LAB's ``.verify-chain-ok`` pass marker, whose content is ``ok <sha>``
    for a commit of that other repository. That marker had been copied into the tracked
    tree, where it reads as evidence for a verification chain this project never ran; it is
    now excluded by ``SOURCE_IGNORED_NAMES`` and removed, and this test holds both halves
    shut: the walk cannot re-copy it, and the manifest cannot still claim it.
    """
    import importlib.util

    spec = importlib.util.spec_from_file_location(
        "migrate_sources_under_coverage_test", TARGET_ROOT / "scripts" / "migrate_sources.py")
    migrator = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(migrator)
    assert migrator._skipped(("design-lab", "config", ".verify-chain-ok"))
    assert migrator._skipped(("apps", "workbench", "node_modules", ".bin", "playwright"))
    assert not migrator._skipped(("design-lab", "config", "task-ledger-r3.json"))

    root_text = str(TARGET_ROOT).replace("\\", "/") + "/"
    copy_ledger = json.loads((TARGET_ROOT / "migration/copies.json").read_text(encoding="utf-8-sig"))
    manifest_targets = {record["target"].replace("\\", "/").removeprefix(root_text)
                        for group in copy_ledger["copies"] for record in group["records"]}
    records = [record for group in copy_ledger["copies"] for record in group["records"]]
    pairs = {(record["source"], record["target"]) for record in records}
    assert len(pairs) == len(records), "a source-destination pair is duplicated"
    destinations = collections.defaultdict(set)
    for source, target in pairs:
        destinations[source].add(target)
        path = TARGET_ROOT / target
        assert path.is_file() and path.resolve().is_relative_to(TARGET_ROOT), target
    extra = sum(len(targets) - 1 for targets in destinations.values())
    assert extra > 0 and len(records) == len(destinations) + extra

    for target, detail in copy_ledger["retired_targets"].items():
        assert target not in manifest_targets and not (TARGET_ROOT / target).exists(), target
        assert detail["reason"] and re.fullmatch(r"[0-9a-f]{64}", detail["sha256"]), detail
    marker = (TARGET_ROOT / "domains" / "design" / "design_lab" / "resources" / "repo"
              / "design-lab" / "config" / ".verify-chain-ok")
    assert not marker.exists()
    assert not any(".verify-chain-ok" in target for target in manifest_targets)



def test_the_tracked_coverage_registers_are_not_stale():
    """A retired builder must report missing sources without changing its historical registers."""
    paths = [TARGET_ROOT / "migration" / f"source-coverage-{name}.csv"
             for name in ("work", "design")]
    assert not any(path.exists() for path in paths)
    check = subprocess.run(
        [sys.executable, "-B", "-X", "utf8",
         str(TARGET_ROOT / "scripts" / "build_source_coverage.py"), "--check"],
        cwd=TARGET_ROOT, capture_output=True, text=True, encoding="utf-8", timeout=60,
    )
    assert check.returncode == 3, check.stdout + check.stderr
    report = json.loads(check.stdout)
    assert report["error"] == "SOURCE_REPO_ABSENT"
    assert report["verdict"] == "NOT_RECOMPUTABLE_HERE"
    assert {item["label"] for item in report["absent"]} == {"work", "design"}
    assert not any(path.exists() for path in paths)


def test_the_coverage_builder_names_the_absent_source_repo_instead_of_crashing(tmp_path, capsys):
    """In a clone the two read-only source trees are simply not there; that must be a verdict.

    ``--check`` used to die inside ``subprocess`` with ``NotADirectoryError`` because the builder
    walked ``REPO_ROOT.parent/WORK-LAB`` without looking. A traceback is the worst possible answer
    for a gate: a reviewer cannot tell it apart from a broken register, and a caller that treats
    "no output" as "not run" silently loses the check. The refusal is asserted against the real
    entry point with the module's own roots redirected at an empty directory -- the same call with
    the real roots present must still do its work (the test right above proves that).
    """
    import importlib.util

    spec = importlib.util.spec_from_file_location(
        "coverage_builder_for_absent_roots",
        TARGET_ROOT / "scripts" / "build_source_coverage.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)

    module.WORK = tmp_path / "WORK-LAB"
    module.DESIGN = tmp_path / "DESIGN-LAB"
    registers = [TARGET_ROOT / "migration" / f"source-coverage-{label}.csv"
                 for label in ("work", "design")]
    assert not any(path.exists() for path in registers)
    out = tmp_path / "verdict.json"
    assert module.main(["--check", "--json-out", str(out)]) == 3, "a missing source root must not be 0"
    payload = json.loads(out.read_text(encoding="utf-8"))
    assert payload["error"] == "SOURCE_REPO_ABSENT", payload
    assert sorted(entry["label"] for entry in payload["absent"]) == ["design", "work"], payload
    assert payload["verdict"] == "NOT_RECOMPUTABLE_HERE", payload

    # one present, one absent: the verdict names only the one that is missing, and a present
    # directory that is merely not a repository is still refused (the builder enumerates a tree)
    (tmp_path / "WORK-LAB").mkdir()
    module.WORK = tmp_path / "WORK-LAB"
    assert module.main(["--check"]) == 3, "only one root present is still not enough"
    single = json.loads(capsys.readouterr().out.strip().splitlines()[-1])
    assert [entry["label"] for entry in single["absent"]] == ["design"], single
    # the write path is the dangerous one: in a clone it would publish "0 enumerated files" as a
    # fact about a repository the run could not read. OUT_DIR is redirected at a scratch directory
    # so the assertion can prove the refusal without being able to damage a tracked register.
    module.OUT_DIR = tmp_path / "out"
    assert module.main([]) == 3, "a refused run must refuse in write mode too"
    assert not (tmp_path / "out").exists() or not list((tmp_path / "out").glob("*.csv"))
    assert not any(path.exists() for path in registers), "refusal re-created a retired register"

def test_a_file_that_only_exists_at_a_branch_tip_still_gets_a_row(tmp_path):
    """The register includes files represented only in the ledger.

    A test file existed only on WORK-LAB's `feat/ledger-truth-20261027`, so the checkout that the
    import walked never showed it, and the register stayed one row short of the ledger while both
    looked complete. The generator now unions the two, and this node drives that new branch at its
    three outcomes -- matching bytes, missing target, differing bytes -- because a synthesized row
    that always reported "verified" would be worse than the row that was missing.
    """
    module = _coverage_module()
    payload = b"BYTES\n"
    digest = module.sha256_of_bytes(payload)
    (tmp_path / "history").mkdir(parents=True)
    (tmp_path / "history" / "ok.ts").write_bytes(payload)
    (tmp_path / "history" / "bad.ts").write_bytes(b"OTHER\n")
    original_root = module.REPO_ROOT
    module.REPO_ROOT = tmp_path
    try:
        row = module._ledger_only_row("work", "a/ok.ts",
                                      {"target_rel": "history/ok.ts", "sha256": digest}, {})
        assert row["path"] == "a/ok.ts" and row["repo"] == "work", row
        assert row["class"] == "COPIED_VERIFIED", row
        assert row["source_sha256"] == digest, row
        assert row["registered"] == "NO", row

        absent = module._ledger_only_row("work", "a/absent.ts",
                                         {"target_rel": "history/nope.ts", "sha256": digest}, {})
        assert absent["class"] == "COPIED_MISSING_IN_TARGET", absent

        drifted = module._ledger_only_row("work", "a/bad.ts",
                                          {"target_rel": "history/bad.ts", "sha256": digest}, {})
        assert drifted["class"] == "COPIED_MISSING_IN_TARGET", (
            "目标字节与台账摘要不同还报 COPIED_VERIFIED，这一行就是在替不存在的字节作证")

        empty = module._ledger_only_row("work", "a/ok.ts", {"target_rel": "", "sha256": digest}, {})
        assert empty["class"] == "COPIED_MISSING_IN_TARGET", (
            "台账行没有目标位置时必须报缺失，而不是拼出一个假路径")
    finally:
        module.REPO_ROOT = original_root


def test_an_archive_link_that_is_not_on_this_machine_stops_claiming_reverification(tmp_path,
                                                                                  monkeypatch):
    """只读统一归档根可能被删除：读不到对象时，登记不许继续说「已按 SHA-256 复验」。

    这一支以前把两种情况合成同一句话——「…已按 SHA-256 复验；本机根缺失时不重新宣告字节」。那句话在
    根还在时读着像复验过，在根被删掉之后**仍然**读着像复验过，于是登记表把一份已经不存在的副本说成
    第二份保险。三个方向都要走到：对象在位且摘要相同 → 证据点名本轮复验；对象不在位 → 同一行的证据
    换成「本机不存在、本轮未复验」并在汇总里计数；对象在位但摘要不符 → 仍然拒绝，不降级成警告。
    """
    module = _coverage_module()
    payload = b"# only in the unified archive\n"
    digest = module.sha256_of_bytes(payload)
    relative = "docs/history/owner-inputs/20261025/WORK-9.svg"
    entry = {"repo": "work", "path": relative, "action": "LINKED_ARCHIVE", "sha256": digest,
             "target_rel": "", "alias_of": "", "linked_location": "_资料库/" + digest + ".md",
             "reason": "容器与非文档格式按 owner 规则不入 Git"}
    root = tmp_path / "Project Archiving"
    monkeypatch.setattr(module, "UNIFIED_ARCHIVE_ROOT", root)
    # The vocabulary guard wants all four dispositions represented; this fixture is one linked row, and
    # that guard has its own falsifier (test_the_archive_disposition_guard_can_actually_fail), so stub it
    # here rather than inventing three more dispositions to satisfy an unrelated rule.
    monkeypatch.setattr(module, "archive_vocabulary_findings", lambda rows: [])
    monkeypatch.setattr(module, "archive_ledger",
                        lambda: ({("work", relative): entry}, {"LINKED_ARCHIVE": 1}))

    def documents():
        return {"work": {"rows": [{"path": relative, "source_sha256": digest}]},
                "design": {"rows": []}}

    absent = documents()
    summary = module.attach_archive_dispositions(absent, {})
    evidence = absent["work"]["rows"][0]["archive_evidence"]
    assert summary["unified_archive_objects_missing_on_this_machine"] == 1, summary
    assert summary["unified_archive_objects_byte_verified"] == 0, summary
    assert "本机不存在" in evidence and "复验一致" not in evidence, evidence
    assert absent["work"]["rows"][0]["archive_disposition"] == "ARCHIVED_ELSEWHERE_LINKED"

    (root / "_资料库").mkdir(parents=True)
    (root / "_资料库" / (digest + ".md")).write_bytes(payload)
    present = documents()
    summary = module.attach_archive_dispositions(present, {})
    assert summary["unified_archive_objects_byte_verified"] == 1, summary
    assert summary["unified_archive_objects_missing_on_this_machine"] == 0, summary
    assert "复验一致" in present["work"]["rows"][0]["archive_evidence"], present["work"]["rows"]

    (root / "_资料库" / (digest + ".md")).write_bytes(b"# somebody else's bytes\n")
    try:
        module.attach_archive_dispositions(documents(), {})
    except SystemExit as refusal:
        assert "UNIFIED_ARCHIVE_DIGEST_MISMATCH" in str(refusal), refusal
    else:
        raise AssertionError("归档对象摘要不符却没有拒绝")


def test_a_copy_record_identifies_its_repo_and_path_not_its_machine_absolute_path():
    """``migration/copies.json`` names a source by repository + path inside it, on any host.

    Measured before this node: ``copied_index()`` keyed by ``Path(source).resolve()`` and
    de-duplicated targets the same way, so the identity of a copied file was the drive layout of
    the machine that ran the copy. On any other root -- another letter, a mirrored tree, a POSIX
    clone where ``D:\\x`` resolves to a path under the current directory -- every lookup missed,
    the register republished each source as "uncopied", and the row counts still printed.
    """
    module = _coverage_module()
    # 合成根，不写这台机器的来源根拼写：克隆复现族禁止测试文件自己拼 "All projects/<仓名>"，
    # 否则环境开关到不了它们（test_v23 / test_v31 会红在这里）。被测的是纯映射，根长什么样不重要。
    roots = {"work": Path("Q:/src/WORK-LAB"), "design": Path("Q:/src/DESIGN-LAB")}
    for source, expected in (
            ("Q:\\src\\WORK-LAB\\packages\\a\\b.py", "work:packages/a/b.py"),
            ("Q:/src/DESIGN-LAB/src/design_lab/z.py", "design:src/design_lab/z.py"),
            # 大小写不同的同一个根：身份不能变
            ("q:/src/work-lab/services/a.py", "work:services/a.py"),
            # 换台的镜像根：配置的根不匹配时按仓名段落回
            ("E:/mirror/WORK-LAB/services/a.py", "work:services/a.py"),
            ("/srv/mirror/DESIGN-LAB/design-lab/config/c.json", "design:design-lab/config/c.json")):
        assert module.source_identity(source, roots) == expected, source
    assert module.source_identity("C:/somewhere/else/x.py", roots) is None
    for target, expected in (
            ("Q:\\fused\\AI-WORK-LAB\\domains\\a\\b.py", "domains/a/b.py"),
            ("/home/you/clone/AI-WORK-LAB/domains/a/b.py", "domains/a/b.py")):
        assert module.target_identity(target) == expected, target


def test_the_copy_index_resolves_one_destination_written_under_two_different_roots(tmp_path,
                                                                                    monkeypatch):
    """A manifest record and a declared copy of the same file are one record, wherever they were written.

    The old comparison resolved both destinations against this machine, so ``D:\\All projects\\…``
    and ``F:/clone/…`` were two different targets and the same source produced two index entries
    under two different keys -- which is how a clone's counts drifted from the published register.
    A source that names neither repository is reported, never silently dropped.
    """
    module = _coverage_module()
    path = tmp_path / "copies.json"
    path.write_text(json.dumps({"copies": [{"records": [
        {"source": "Q:\\src\\WORK-LAB\\packages\\a\\b.py",
         "target": "Q:\\fused\\AI-WORK-LAB\\domains\\a\\b.py",
         "sha256_source": "s", "sha256_target": "t"}]}]}, ensure_ascii=False), encoding="utf-8")
    monkeypatch.setattr(module, "COPIES", path)
    monkeypatch.setattr(module, "declared_file_copies", lambda: [
        {"source": "E:/mirror/WORK-LAB/packages/a/b.py",
         "target": "F:/clone/AI-WORK-LAB/domains/a/b.py",
         "sha256_source": "s2", "sha256_target": "t2", "declared_by": "test"},
        {"source": "C:/other/tree/packages/a/b.py",
         "target": "F:/clone/AI-WORK-LAB/domains/other.py",
         "sha256_source": "s3", "sha256_target": "t3", "declared_by": "test"}])
    index, unmapped = module.copied_index({"work": Path("E:/mirror/WORK-LAB"),
                                           "design": Path("E:/mirror/DESIGN-LAB")})
    assert list(index) == ["work:packages/a/b.py"], sorted(index)
    assert len(index["work:packages/a/b.py"]) == 1, index["work:packages/a/b.py"]
    assert unmapped == ["C:/other/tree/packages/a/b.py"], unmapped


def test_a_foreign_source_defect_does_not_become_this_projects_warning(tmp_path):
    """The register reads AST facts out of read-only foreign files; their Python-style noise stays there.

    Measured in the 2026-11-04 full-suite receipt: exactly ``1 warning``,
    ``<unknown>:5: SyntaxWarning: invalid escape sequence '\\ '` -- the coverage builder parsing a
    WORK-LAB file whose docstring carries an unescaped Windows path. Two responses were wrong:
    editing that file (the source repositories are read-only here, and its bytes are archived under
    ``docs/history/``), or leaving the noise in every receipt so nobody can tell "0 warnings" from
    "one warning nobody explained". So the suppression is scoped to the one parse, and SyntaxError
    still has to mean "no facts".
    """
    import warnings

    module = _coverage_module()
    repo = tmp_path / "source"
    (repo / "scripts").mkdir(parents=True)
    (repo / "scripts" / "escaped.py").write_text(
        '"""A docstring with a Windows path: C:\\ Program Files\\ x."""\n'
        'if __name__ == "__main__":\n    print("hi")\n', encoding="utf-8")
    with warnings.catch_warnings():
        warnings.simplefilter("error", SyntaxWarning)
        has_main, names = module._module_facts(repo, "scripts/escaped.py")
    assert has_main is True, "the parse did not happen at all, so the suppression hides a real failure"
    assert "print" not in names

    (repo / "scripts" / "broken.py").write_text("def oops(:\n", encoding="utf-8")
    assert module._module_facts(repo, "scripts/broken.py") == (False, []), (
        "a file that cannot be parsed must still report no facts -- the widened filter may silence "
        "noise, not swallow real errors")


def test_a_tracked_byte_the_hazard_gate_cannot_open_blocks_instead_of_passing(tmp_path, capsys,
                                                                              monkeypatch):
    """A printed denominator has to mean "I read this many", not "the index lists this many".

    The scanner printed ``scanned_files = len(tracked_files())`` while an unreadable file fell through
    ``except OSError: continue`` -- so a hazard sitting in a byte the gate could not open would have
    been reported as covered, and the run would still look like ``7311 files, 0 blocking``. The same
    shape was caught in the population tool from the other side: one frozen input lives at a
    260-character path, so a plain read raised ``FileNotFoundError`` and the scan silently covered
    7310 of 7311 files.
    """
    import importlib.util
    import json
    import subprocess

    spec = importlib.util.spec_from_file_location(
        "hazards_scan_coverage", TARGET_ROOT / "scripts" / "check_public_hazards.py")
    haz = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(haz)

    subprocess.run(["git", "init", "-q", str(tmp_path)], check=True, capture_output=True)
    (tmp_path / "clean.md").write_text("no secrets here\n", encoding="utf-8")
    # assembled, never written whole: the repo's own bytes must not carry a full key shape, which is
    # why the AWS-prefix node above keeps prefix and body in separate literals
    key_shape = "AKIA" + "ABCDEFGHIJKLMNOP"
    (tmp_path / "hidden.md").write_text(key_shape + "\n", encoding="utf-8")
    subprocess.run(["git", "-C", str(tmp_path), "add", "-A"], check=True, capture_output=True)
    (tmp_path / "hidden.md").unlink()
    monkeypatch.setattr(haz, "ROOT", tmp_path)
    monkeypatch.setattr(haz, "LEDGER", tmp_path / "config" / "secret-scan-adjudications.json")

    rc = haz.main([])
    document = json.loads(capsys.readouterr().out.splitlines()[0])
    assert document["scanned_files"] == 2 and document["files_read"] == 1, document
    assert document["files_unreadable"] == 1 and document["unreadable_paths"] == ["hidden.md"], (
        "an unopenable tracked byte was dropped from the scan while the printed count kept claiming "
        "the whole index: %s" % document)
    assert rc == 1, "a scan that did not cover the tree may not exit 0"

    # positive control: the same tree, same bytes, readable again -- the refusal came from the hole
    (tmp_path / "hidden.md").write_text(key_shape + "\n", encoding="utf-8")
    rc = haz.main([])
    document = json.loads(capsys.readouterr().out.splitlines()[0])
    assert rc == 0 and document["files_read"] == 2 and document["files_unreadable"] == 0, document




def test_the_coverage_check_report_names_the_rows_it_found_different():
    """``rows_changed: {"work": 1579}`` refused without saying what differed -- so it now says.

    Measured the hard way this batch: a clone of the same commit answered rc=1 with counts only,
    and the next three questions were all guesses about which column carried the difference.
    ``_drift`` already returns strings of the shape ``<path>: class,reason``, so publishing a
    bounded sample is free and turns the refusal into something a reader can act on. The report is
    built by a function rather than inline for the same reason: producing ``drift`` costs minutes
    of source-tree hashing, and a guard for the answer should not have to pay that to exist.
    """
    import build_source_coverage as coverage

    drifted = {"work": ["a.py: class,authority", "b.py: reason"], "design": []}
    report = coverage.check_report(drifted, ["design"], ["c.py"])
    assert report["drifted"] == ["work"], report
    assert report["rows_changed"] == {"work": 2, "design": 0}, report
    assert report["drift_sample"] == {"work": ["a.py: class,authority", "b.py: reason"]}, report
    assert report["unreconciled"] == ["design"], report
    assert report["copy_identity_unmapped"] == 1, report

    clean = coverage.check_report({"work": [], "design": []}, [], [])
    assert clean["drifted"] == [] and clean["drift_sample"] == {}, clean

    # a sample longer than the bound is still a bounded sample: the report must not become a
    # multi-megabyte stdout on the day a real drift spans thousands of rows
    many = coverage.check_report({"work": ["row%d: class" % i for i in range(1579)]}, [], [])
    assert len(many["drift_sample"]["work"]) == 5 and many["rows_changed"]["work"] == 1579, many


def test_a_destination_is_published_inside_the_repository_not_on_a_machine():
    r"""A clone of this commit used to publish ``D:\All projects\AI-WORK-LAB\…`` in ``target``.

    The value came from ``migration/copies.json``, which records the absolute path the copy was
    written to, and the generator cut the prefix off against *the checkout that was running*: in
    the machine that ran the migration the prefix matched, in a clone it did not, and the fallback
    published the whole machine path -- while the digest was computed by opening the main
    checkout's file. Measured: 188 work rows and 2,144 design rows differed, plus the ordering
    shift those absolute keys caused.
    """
    import build_source_coverage as coverage

    # the same fact on any host: the anchor is the repository's own name inside the path
    assert coverage.published_target(
        "D:/All projects/AI-WORK-LAB/domains/work/x.py") == "domains/work/x.py"
    assert coverage.published_target(
        "E:/mirror/AI-WORK-LAB/domains/work/x.py") == "domains/work/x.py"
    assert coverage.published_target("domains/work/x.py") == "domains/work/x.py"

    # An unrelated absolute path must not be reinterpreted as a checkout destination.
    source_repo_destination = "C:/outside/source-checkout/x.py"
    for unrelated in ("C:/Users/other/elsewhere/x.py", source_repo_destination):
        try:
            coverage.published_target(unrelated)
        except SystemExit as refusal:
            assert "DESTINATION_NOT_INSIDE_ANY_CHECKOUT" in str(refusal), refusal
        else:
            raise AssertionError("一个不属于任何本仓检出的目的地被静默发布了：%s" % unrelated)

    clean = {"work": {"rows": [{"path": "a", "target": "domains/work/x.py",
                                "archive_target": "domains/work/x.py"}]}}
    assert coverage.machine_path_findings(clean) == [], coverage.machine_path_findings(clean)
    dirty = json.loads(json.dumps(clean))
    dirty["work"]["rows"][0]["target"] = "D:/All projects/AI-WORK-LAB/domains/work/x.py"
    findings = coverage.machine_path_findings(dirty)
    assert len(findings) == 1 and "|a:target=" in findings[0], findings


def test_a_destination_under_the_running_checkout_is_measured_from_that_checkout(tmp_path, monkeypatch):
    """The first verification clone of the portable-anchor fix was itself mis-anchored.

    ``declared_file_copies()`` builds destinations as ``REPO_ROOT / dst_rel``, so in a clone the
    value already is a path inside *that* checkout. Cutting only at the repository-name segment --
    which appears once there, at the outside -- left the run directory inside the cell:
    ``.project-local/clonerepro-…/c/domains/x.py``, and 31 work rows changed class because the
    register no longer believed its own destination existed. Measured from the row samples, not
    inferred: this is what the clone's ``--check`` printed before the rule was fixed.
    """
    import build_source_coverage as coverage

    nested = tmp_path / ".project-local" / "clonerepro-1" / "c"
    nested.mkdir(parents=True)
    monkeypatch.setattr(coverage, "REPO_ROOT", nested.resolve())
    assert coverage.published_target(str(nested / "domains" / "work" / "x.py")) \
        == "domains/work/x.py"
    # the identity key must agree with the published cell or the index misses its own rows
    assert coverage.target_identity(str(nested / "domains" / "work" / "x.py")) == "domains/work/x.py"

    # and rule two still carries a path written on a machine nobody is sitting at
    assert coverage.published_target("F:/clone/AI-WORK-LAB/domains/work/x.py") == "domains/work/x.py"
    source_repo_destination = "C:/outside/source-checkout/x.py"
    for unrelated in (source_repo_destination, "C:/somewhere/else/x.py"):
        try:
            coverage.published_target(unrelated)
        except SystemExit as refusal:
            assert "DESTINATION_NOT_INSIDE_ANY_CHECKOUT" in str(refusal), refusal
        else:
            raise AssertionError("机器上别处的绝对路径被当成仓内去向发布了：%s" % unrelated)


def test_offline_build_refuses_reused_or_escaping_run_ids(tmp_path, monkeypatch):
    """A run name cannot overwrite old evidence or escape the build directory."""
    from scripts import build_offline_install as build

    build_root = tmp_path / "build"
    build_root.mkdir()
    saved = build_root / "saved"
    saved.mkdir()
    (saved / "keep").write_text("preserve", encoding="utf-8")
    monkeypatch.setattr(build, "BUILD_ROOT", build_root)
    monkeypatch.setattr(build, "interpreter_version", lambda _python: "controlled-test")
    missing_python = tmp_path / "missing-python"
    assert build.main(["--run-id", "saved", "--python", str(missing_python)]) == 2
    assert build.main(["--run-id", "../escape", "--python", str(missing_python)]) == 2
    assert sorted(path.name for path in saved.iterdir()) == ["keep"]
    assert not (tmp_path / "escape").exists()


def test_offline_build_staging_never_removes_a_previous_tree(tmp_path, monkeypatch):
    from scripts import build_offline_install as build

    src = tmp_path / "src"
    src.mkdir()
    sentinel = src / "keep"
    sentinel.write_text("preserve", encoding="utf-8")
    attempted = []
    monkeypatch.setattr(build.shutil, "rmtree", lambda path, *_a, **_k: attempted.append(path))
    with pytest.raises(OSError):
        build.stage_source(tmp_path)
    assert attempted == []
    assert sentinel.read_text(encoding="utf-8") == "preserve"


def test_install_verification_staging_never_removes_a_previous_tree(tmp_path, monkeypatch):
    from scripts import verify_isolated_install as verify

    staging = tmp_path / "staging"
    staging.mkdir()
    sentinel = staging / "keep"
    sentinel.write_text("preserve", encoding="utf-8")
    attempted = []
    monkeypatch.setattr(verify.shutil, "rmtree", lambda path, *_a, **_k: attempted.append(path))
    with pytest.raises(OSError):
        verify.run_regression(Path(sys.executable), staging, {}, [], [])
    assert attempted == []
    assert sentinel.read_text(encoding="utf-8") == "preserve"


@pytest.mark.parametrize("kind", ["coverage", "traceability", "f01"])
def test_register_noop_leaves_identical_bytes_and_file_identity(tmp_path, monkeypatch, kind):
    """A rebuild of identical rows must not replace its target or make a sibling temp."""
    from scripts import build_f01_disposition as f01
    from scripts import build_requirement_traceability as trace
    from scripts import build_source_coverage as coverage

    target = tmp_path / (kind + ".csv")
    if kind == "coverage":
        rows = [{"repo": "work", "path": "fixture.py", "class": "COPIED", "reason": "fixture"}]
        run = lambda: coverage.write_csv(rows, target)
    elif kind == "traceability":
        rows = [{"来源行标识": "fixture", "要求原文": "fixture", "当前实现位置": "",
                 "验证证据": "", "状态": "PARTIAL", "依据说明": "fixture"}]
        run = lambda: trace.write_csv(rows, target, [])
    else:
        source = tmp_path / "source"
        source.mkdir()
        (source / "fixture.py").write_text("fixture\n", encoding="utf-8")
        monkeypatch.setattr(f01, "OUT_CSV", target)
        monkeypatch.setattr(f01, "WORK_ROOT", source)
        monkeypatch.setattr(f01, "registered_work_paths", lambda: {"fixture.py": {"来源键": "fixture"}})
        monkeypatch.setattr(f01, "copied_source_paths", lambda: set())
        monkeypatch.setattr(f01, "build_runtime_import_graph", lambda: {
            "entries": [], "reachable": set(), "universe": 1})
        monkeypatch.setattr(f01, "classify", lambda *_args: ("TOOL_NOT_RUNTIME", "", "fixture", ""))
        run = lambda: f01.main([])
    run()
    before = target.read_bytes()
    metadata = target.stat()
    attempted = []
    original = os.replace

    def trap(path, destination):
        if Path(destination) == target:
            attempted.append(Path(path))
        return original(path, destination)

    with monkeypatch.context() as patch:
        patch.setattr(os, "replace", trap)
        run()
    after = target.stat()
    assert target.read_bytes() == before and attempted == []
    assert (after.st_dev, after.st_ino, after.st_mtime_ns) == (
        metadata.st_dev, metadata.st_ino, metadata.st_mtime_ns)
    if kind == "f01":
        assert f01.main(["--check"]) == 0
        drifted = before + b"drift\n"
        target.write_bytes(drifted)
        assert f01.main(["--check"]) == 1
        assert target.read_bytes() == drifted, "check mode rewrote the drift it was asked to report"


def test_changed_register_is_staged_inside_project_local(tmp_path, monkeypatch):
    from scripts import atomic_register

    target = tmp_path / "changed.csv"
    target.write_bytes(b"before\n")
    replaced = []
    original = os.replace

    def capture(source, destination):
        replaced.append((Path(source), Path(destination)))
        return original(source, destination)

    monkeypatch.setattr(os, "replace", capture)
    assert atomic_register.publish_bytes(target, b"after\n") is True
    assert target.read_bytes() == b"after\n"
    assert len(replaced) == 1 and replaced[0][1] == target
    assert replaced[0][0].parent == TARGET_ROOT / ".project-local/runs/register-write"
