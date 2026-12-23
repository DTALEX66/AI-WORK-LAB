"""Guards for ``scripts/measure_citation_population.py`` -- the tool two entry numbers came from.

This project has now published two wrong figures of exactly this kind: a "322 tracked files carry the
machine account name" that also counted the public repo owner ``DTALEX66`` (same letters), and a
"621 prose ``.py:line`` cites" produced by a script that quietly skipped ``docs/history/`` -- 860 of
the real 1482 cites, silently, which is a truncated listing read as an absence. So the tool is
tracked, and these nodes are what keep it honest: the ownership rule is checked at prefix boundaries
(a copied tree must not claim ``domains/design_lab``, and ``AGENTS.md`` is not a copy of anything), the
account pattern must not fire on the repo-owner token, a missing ledger or an undeterminable account
name must abort rather than return a reassuring zero, and the bucket sums must equal the totals the
entry quotes.
"""
from __future__ import annotations

import importlib.util
import json
import pathlib
import re
import sys

import pytest

TARGET_ROOT = pathlib.Path(__file__).resolve().parents[2]
SCRIPT = TARGET_ROOT / "scripts" / "measure_citation_population.py"


def _machine_path(account):
    """A home path for a synthetic account, spelled at run time.

    Writing the finished string into this file would put a machine path in tracked bytes -- the very
    population the tool measures and the guard below refuses to find outside one register.
    """
    return "C:\\Users\\%s\\work" % account


@pytest.fixture(scope="module")
def module():
    spec = importlib.util.spec_from_file_location("measure_citation_population_live", SCRIPT)
    document = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = document
    spec.loader.exec_module(document)
    return document


def test_ownership_is_decided_at_prefix_boundaries_not_by_a_suffix(module):
    """The rule that made ``AGENTS.md`` look like a migrated copy, fixed and then pinned."""
    claimed = {"domains/design", "domains/design/design_lab/runtime/paths.py"}
    assert module.owner_of("domains/design/thing.py", claimed) == "migrated_copy"
    assert module.owner_of("domains/design/design_lab/runtime/paths.py", claimed) == "migrated_copy"
    # a sibling whose name merely starts with the same letters is NOT inside the copied tree
    assert module.owner_of("domains/design_lab/other.py", claimed) != "migrated_copy", (
        "prefix matching without a boundary swallowed a sibling tree -- the same defect that would"
        " have made a source-record count look smaller than it is")
    # and a root file ending in the same text as a ledger entry is not that entry
    assert module.owner_of("AGENTS.md", claimed | {"design-lab/AGENTS.md"}) != "migrated_copy", (
        "an endswith-style match claimed this repo's own root instruction file as a source copy")
    assert module.owner_of("backend/v1.py", set()) == "own_code_and_checks"
    assert module.owner_of("migration/copies.json", set()) == "generated_register"
    assert module.owner_of("docs/CODEX-AUDIT-ENTRY.md", set()) == "append_only_history"
    assert module.owner_of("docs/authority-202610/anything.md", set()) == "frozen_source_input"


def test_the_repo_owner_token_is_not_an_account_mention(module, tmp_path):
    """``DTALEX66`` contains the account letters; counting it is what inflated 218 into 322."""
    (tmp_path / "owner.md").write_text("cloned from DTALEX66/AI-WORK-LAB\n", encoding="utf-8")
    (tmp_path / "paths.md").write_text(_machine_path("alex") + "\n", encoding="utf-8")
    (tmp_path / "bare.md").write_text("user alex signed off here\n", encoding="utf-8")
    document = module.measure(root=tmp_path, account="alex", claimed=set(),
                              files=["owner.md", "paths.md", "bare.md"])
    buckets = document["by_ownership"]
    total = {field: sum(buckets[key][field] for key in buckets)
             for field in ("account_mentions", "absolute_machine_paths")}
    assert total["account_mentions"] == 2, (
        "the repo-owner token was counted as an account mention again: %s" % buckets)
    assert total["absolute_machine_paths"] == 1, buckets
    assert document["totals"]["files"] == 2, buckets


def test_a_different_person_named_alex_is_not_this_machines_account(module, tmp_path):
    """The two machine-name counters are asymmetric on purpose, and that asymmetry is what this pins.

    ``account_mentions`` is case-sensitive -- the account's own spelling is what shows up in a leaked path
    or a quoted user name. The tracked tree contains frozen archive objects naming "Alex Atallah" and
    "Alex Garcia"; a case-insensitive token would add them to the population, which is the 218-into-322
    mistake running backwards. A lowercase *path* is still the same leak though, so
    ``absolute_machine_paths`` keys on the drive shape case-insensitively -- a person's name cannot
    produce ``C:/users/...``.
    """
    (tmp_path / "person.md").write_text("Zzq Atallah and Zzq Garcia were both quoted\n",
                                        encoding="utf-8")
    (tmp_path / "path.md").write_text("cache = D:/work/zzq/models/snap.safetensors\n",
                                      encoding="utf-8")
    (tmp_path / "url.md").write_text("remote https://github.com/DTALEX66/AI-WORK-LAB.git\n",
                                     encoding="utf-8")
    document = module.measure(root=tmp_path, account="ZZQ", claimed=set(),
                              files=["person.md", "path.md", "url.md"])
    buckets = document["by_ownership"]
    total = {field: sum(buckets[key][field] for key in buckets)
             for field in ("account_mentions", "absolute_machine_paths")}
    assert total["account_mentions"] == 0, (
        "另一个人的名字被算成本机账号名，人群又会虚涨：%s" % buckets)
    assert total["absolute_machine_paths"] == 1, (
        "小写拼法的真实路径漏掉了，或公开仓库主名的 URL 被当成机器路径：%s" % buckets)


def test_a_home_path_may_end_at_the_account_directory_but_a_url_may_not_start_one(module, tmp_path):
    """Three bounds of one rule, each found by measuring the population rather than guessing at it.

    ``C:\\Users\\alex`` -- a home path that stops at the account directory -- was invisible: the drive
    branch demanded a separator *after* the name. Five frozen inputs write that shape. A sixth writes the
    home fragment a table cell uses -- ``（Users/<account>/AppData/…）``, no drive in front, no leading
    slash -- and carries no standalone account token either, so that one sat outside **both** counters at
    once; admitting it costs one file for one file on this tree, which is why it was measured first.
    The other bound is the no-whitespace span: measured over this tree, letting the rule cross whitespace
    to reach the name counts three files that are not paths (``https://app.notion.com/…-DT alex/tag`` and
    two archive objects), and dropping the trailing separator as well takes it to fourteen -- ``s:`` from
    ``https:`` is a perfectly plausible drive letter. Over-counting a leak is recoverable; counting other
    people's names as this machine is the mistake that turned 218 into 322.
    """
    (tmp_path / "ends-here.md").write_text("home = C:\\Users\\zzq\n", encoding="utf-8")
    (tmp_path / "url.md").write_text("read s://app.notion.com-DT zzq/tag, and OpenZZQ too\n",
                                     encoding="utf-8")
    (tmp_path / "fragment.md").write_text("| 镜像 | （Users/zzq/AppData/Temp/a0） |\n", encoding="utf-8")
    (tmp_path / "prose.md").write_text("GitHub users/zzq 这种写法不是目录\n", encoding="utf-8")

    def totals(*names):
        document = module.measure(root=tmp_path, account="zzq", claimed=set(), files=list(names))
        return document["totals"]

    ends = totals("ends-here.md")
    assert ends["absolute_machine_paths"] == 1, (
        "以账号目录收尾的主目录没算进机器路径——盘符分支要求名字后面还有一个分隔符，那一格于是整体漏计：%s"
        % ends)
    assert ends["account_mentions"] == 1, ends
    url = totals("url.md")
    assert url["absolute_machine_paths"] == 0, (
        "URL 里的 s: 被当成盘符：含空白的那段文本不是路径，盘符前缀后面必须紧跟 users/home 才算目录：%s"
        % url)
    assert url["account_mentions"] == 1, (
        "独立 token 的口径变了，账号名人群就不是原来那一个：%s" % url)
    fragment = totals("fragment.md")
    assert fragment["absolute_machine_paths"] == 1, (
        "没有盘符、前面只有一个全角括号的 home 片段没被计入——那是现数里最后一个漏计的形状：%s" % fragment)
    assert fragment["account_mentions"] == 0, (
        "片段里账号名前是斜杠，不该同时算成独立 token，人群会重复计数：%s" % fragment)
    prose = totals("prose.md")
    assert prose["absolute_machine_paths"] == 0, (
        "`users/zzq` 后面没有分隔符就不是目录，散文里的仓库路径不该进机器路径人群：%s" % prose)
    all_four = totals("ends-here.md", "url.md", "fragment.md", "prose.md")
    assert (all_four["files_with_absolute_paths"], all_four["files_with_account_mentions"]) == (2, 2), (
        "四个形状的文件级计数不是一路径、一提及各两个：%s" % all_four)


def test_a_missing_ledger_aborts_instead_of_narrowing_the_scan(module, tmp_path, monkeypatch):
    """Zero looks like a clean bill of health; here an unreadable ledger must be a refusal."""
    with pytest.raises(SystemExit) as abort:
        module.measure(root=tmp_path, account="", claimed=set(), files=["x.py"])
    assert "MEASUREMENT_PREREQ_MISSING" in str(abort.value)

    missing = tmp_path / "nope"
    missing.mkdir()
    monkeypatch.setattr(module, "COPIES", missing / "copies.json")
    with pytest.raises(SystemExit) as abort:
        module.ledger_targets()
    assert "MEASUREMENT_LEDGER_ABSENT" in str(abort.value)

    (missing / "migration").mkdir()
    (missing / "migration" / "copies.json").write_text('{"copies": []}', encoding="utf-8")
    monkeypatch.setattr(module, "COPIES", missing / "migration" / "copies.json")
    assert module.ledger_targets() == set()

    # a ledger of the wrong shape is refused too -- a key typo is how claimed came back empty once
    (missing / "migration" / "copies.json").write_text('{"generated_at": "x"}', encoding="utf-8")
    with pytest.raises(SystemExit) as abort:
        module.ledger_targets()
    assert "MEASUREMENT_LEDGER_SHAPE" in str(abort.value)


def test_the_tool_scans_every_tracked_byte_or_names_the_ones_it_missed(module):
    """A denominator that counts files the reader never opened would shrink the population quietly.

    One frozen input sits at a 260-character path (``docs/history/sources-20261101/design/docs/audits/
    DESIGN-LAB-UIKIT-CONFORMANCE-2026-09-28/session/hermes-legacy/runtime/reconstruction/
    c4-4768-.../source-swap.svg``); a plain Windows read reports that as ``FileNotFoundError``, so the
    first version of this tool scanned 7310 of 7311 tracked files and said nothing about it. The
    hazard gate already reads through the long-form prefix; the measurement has to cover the same tree.
    """
    tracked = module.tracked_files()
    document = module.measure()
    assert document["files_tracked"] == len(tracked), (
        "the scan list and the index disagree: %s vs %s"
        % (document["files_tracked"], len(tracked)))
    assert document["files_unreadable"] == 0, (
        "tracked bytes the reader could not open are outside both populations: %s"
        % document["unreadable_paths"])
    assert document["files_scanned"] == len(tracked), (
        "files_scanned dropped below the index while the published totals kept quoting the whole tree")


def test_a_tracked_byte_the_disk_refuses_to_open_is_named_not_dropped(module, tmp_path):
    """A file that cannot be read is not a file with zero cites.

    The first version of the tool ended its read in ``except OSError: continue``, which is how a tree of
    7311 tracked files was measured as 7310 scanned -- one frozen input sits at a 260-character path, so
    a plain Windows read calls it ``FileNotFoundError``. The count moved by nothing here (that file has
    no cites), but the denominator lied, and a *hit* living in such a file would have vanished.
    """
    import subprocess
    subprocess.run(["git", "init", "-q", str(tmp_path)], check=True, capture_output=True)
    (tmp_path / "keep.md").write_text("nothing to see\n", encoding="utf-8")
    (tmp_path / "gone.md").write_text(_machine_path("alex") + "\\secret.md\n", encoding="utf-8")
    subprocess.run(["git", "-C", str(tmp_path), "add", "-A"], check=True, capture_output=True)
    (tmp_path / "gone.md").unlink()
    listed = subprocess.run(["git", "-C", str(tmp_path), "ls-files", "-z"],
                            capture_output=True, check=True).stdout
    files = [row.decode("utf-8", "replace") for row in listed.split(b"\0") if row]
    document = module.measure(root=tmp_path, account="alex", claimed=set(), files=files)
    assert document["files_tracked"] == 2 and document["files_scanned"] == 1, document
    assert document["files_unreadable"] == 1 and document["unreadable_paths"] == ["gone.md"], (
        "an unopenable tracked byte must be named in the receipt, not absorbed into a smaller scan: %s"
        % document)
    assert document["totals"]["absolute_machine_paths"] == 0, (
        "the unreadable byte is excluded from the population -- which is exactly why it has to be"
        " printed instead of hidden")


def test_the_published_totals_recompute_and_the_buckets_account_for_every_file(module):
    """The number quoted in the entry must be reproducible from the tool, and internally closed."""
    first = module.measure()
    second = module.measure()
    assert json.dumps(first, sort_keys=True) == json.dumps(second, sort_keys=True), (
        "the measurement is not deterministic, so no register may quote it")
    sums = {field: sum(bucket[field] for bucket in first["by_ownership"].values())
            for field in ("files", "line_cites", "account_mentions", "absolute_machine_paths",
                          "files_with_line_cites", "files_with_account_mentions",
                          "files_with_absolute_paths", "files_with_account_mention_and_path")}
    assert sums == first["totals"], "bucketed counts do not add up to the published totals"
    assert first["files_scanned"] == len(module.tracked_files())
    assert first["files_unreadable"] == 0
    assert not any(path.startswith("docs/history/sources-20261101/")
                   for path in module.tracked_files())
    assert first["by_ownership"]["own_code_and_checks"]["line_cites"] > 0, (
        "the subset a guard may widen into is empty -- check the ownership prefixes")


def test_per_shape_file_counts_keep_the_two_denominators_apart(module, tmp_path):
    """Every shape needs its own file counter, or a published file count cannot be re-run.

    §15.45 said 218 tracked files carry the account name and 168 of those also carry a whole machine path.
    Neither figure came out of the tracked tool: ``totals.files`` counts a file once for *any* shape, so
    the pair came from a scratch script run over a mention-only population. A reader who instead took
    "files with a path" from the whole tree gets 389 today -- a different denominator wearing the same
    sentence. Both figures are now produced by this tool, intersection included.
    """
    (tmp_path / "mention.md").write_text("user zzq signed off, see scripts/x.py:12\n",
                                         encoding="utf-8")
    (tmp_path / "path.md").write_text("cache = /home/zzq/models/snap.safetensors\n", encoding="utf-8")
    (tmp_path / "both.md").write_text(_machine_path("zzq") + "\n", encoding="utf-8")
    (tmp_path / "quiet.md").write_text("nothing here\n", encoding="utf-8")
    document = module.measure(root=tmp_path, account="zzq", claimed=set(),
                              files=["mention.md", "path.md", "both.md", "quiet.md"])
    totals = document["totals"]
    assert totals["files_with_account_mentions"] == 2, totals
    assert totals["files_with_absolute_paths"] == 2, totals
    assert totals["files_with_account_mention_and_path"] == 1, (
        "交集就是 168 那一格的定义，写成\"任一形态\"会把冻结来源的故事用一个更大的数重讲一遍：%s"
        % totals)
    assert totals["files_with_line_cites"] == 1, totals
    assert totals["files"] == 3, "一个没有任何命中的文件进了人群：%s" % totals

    real = module.measure()
    fields = ("files_with_line_cites", "files_with_account_mentions",
              "files_with_absolute_paths", "files_with_account_mention_and_path")
    assert {field: sum(bucket[field] for bucket in real["by_ownership"].values())
            for field in fields} == {field: real["totals"][field] for field in fields}, (
        "逐形态文件数与桶不自洽")
    assert real["totals"]["files_with_account_mention_and_path"] <= min(
        real["totals"]["files_with_account_mentions"],
        real["totals"]["files_with_absolute_paths"]), "交集大于它的任一侧，计数写错了"


def test_the_root_build_config_is_inside_the_checked_cite_face(module, tmp_path):
    """A cite written outside the four source prefixes used to age in silence; pyproject has seven.

    ``pyproject.toml`` explains why the install tree mirrors the repository root and names seven
    locations to do it. The checked face was ``scripts/ tests/ backend/ domains/work/``, so those seven
    were verified by hand once and by nothing since. Root-level markdown is in the same face now.
    """
    (tmp_path / "tiny.py").write_text("def a():\n    return 1\n", encoding="utf-8")
    (tmp_path / "pyproject.toml").write_text("# the reason lives in tiny.py:99\n", encoding="utf-8")
    report = module.own_cite_liveness(root=tmp_path, files=["tiny.py", "pyproject.toml"])
    assert [row["cite"] for row in report["broken"]] == ["tiny.py:99"], (
        "根级构建配置里的引用没进检查面：面一旦收窄，这条必须红，而不是安静地少测一条：%s"
        % report["broken"])
    assert report["summary"]["cites"] == 1, report["summary"]
    assert report["by_shape"] == {"anchor": 0, "line": 1, "symbol": 0}, report["by_shape"]

    real = module.own_cite_liveness()
    rows = {row["file"]: row for row in real["by_file"]}
    assert "pyproject.toml" in rows, "本仓的构建配置不在逐件清单里：%s" % sorted(rows)[:8]
    assert rows["pyproject.toml"]["broken"] == 0, rows["pyproject.toml"]
    assert sum(real["by_shape"].values()) == real["summary"]["cites"], (
        "形态分列与总条数不一致，说明有一类引用没被分类：%s vs %s"
        % (real["by_shape"], real["summary"]["cites"]))


#: Cites that resolve to a tracked file but name a location inside it that is deliberately false: the
#: node asserts the *refusal*, so that pointer must stay broken. The list lives in one tracked data file
#: read by both the instrument and this guard -- a second copy of an allowance list is a second list;
#: what stays implemented twice on purpose is the judgement, not the data.
#:
#: Cites whose path is not in the tracked tree at all are NOT listed there. Those are syntax examples and
#: sandbox fixtures (a generic ``test_method`` in a docstring, a builder file the test creates inside a
#: tmp_path, a receipt path under ``.project-local``); there is no byte of ours for them to have drifted
#: away from, and forcing a per-row exemption for each would turn the guard into a list someone deletes
#: to get green -- the exact failure this project has already had once.
LEDGER_PATH = TARGET_ROOT / "config" / "citation-exemptions.json"


def _ledger(section, *keys):
    """One section of the shared ledger, keyed the way this guard keys it, reasons mandatory."""
    document = json.loads(LEDGER_PATH.read_text(encoding="utf-8-sig"))
    if document.get("schema") != "ai-work-lab/citation-exemptions/v1":
        raise AssertionError("豁免清单 %s 的 schema 不是预期那一份：%r"
                             % (LEDGER_PATH.name, document.get("schema")))
    rows = document[section]
    out = {}
    for row in rows:
        if not str(row.get("why", "")).strip():
            raise AssertionError("%s 里有条目没有理由：%r —— 无原因的豁免等于可以随便加" % (section, row))
        out[tuple(row[key] for key in keys)] = row["why"]
    return out


SYNTHETIC_LOCATIONS = _ledger("own_prose", "citing", "target", "tail")

#: Custody classes whose bytes this repo may not rewrite: owner-delivered inputs, byte-for-byte migrated
#: copies claimed by ``migration/copies.json`` by digest, and the append-only audit history. A dead cite
#: found inside them is a declaration problem (DECLARED_REWORK + ledger re-capture), never an excuse to
#: edit the copy -- which is exactly the mistake this batch had to revert.
UNEDITABLE_CUSTODY = frozenset({"frozen_source_input", "migrated_copy", "append_only_history"})
#: dead cites that live in those bytes, named so nothing edits them. They are declarations of history, so
#: the guard still insists each one remains dead: a stale declaration is the cover the next real breakage
#: would slide under.
FROZEN_DEAD_CITES = set(_ledger("frozen_dead_cites", "citing", "cite"))

CITE_IN_TEXT = re.compile(r"(?P<cite>[\w./-]+\.py(?:::[A-Za-z_]\w*|:\d+(?:-\d+)?|#[^\s,;)\]\"`]+))")
#: identity keys of the migration map name a file in the SOURCE repository's layout. They are a row's id,
#: not a claim about where our implementation lives, so the liveness rule must not be pointed at them.
FOREIGN_SOURCE_PREFIXES = ("src/design_lab/", "src/work/", "design-lab/", "work-lab/")
DEF_NAME = re.compile(r"^\s*(?:def|class)\s+(?P<name>[A-Za-z_]\w*)")
BIND_NAME = re.compile(r"^\s*(?P<name>[A-Za-z_]\w*)\s*[:=]")


def _line_count(path):
    try:
        return len(path.read_text(encoding="utf-8", errors="replace").splitlines())
    except (OSError, UnicodeDecodeError):
        return 0


def _defines_exactly_once(path, name):
    hits = 0
    try:
        lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
    except (OSError, UnicodeDecodeError):
        return False
    for text in lines:
        match = DEF_NAME.match(text) or BIND_NAME.match(text)
        if match and match.group("name") == name:
            hits += 1
    return hits == 1


def _split_cite(cite):
    """``path``, kind and the tail -- the three shapes a prose cite can take."""
    if "::" in cite:
        head, _sep, name = cite.partition("::")
        return head, "symbol", name
    match = re.match(r"^(?P<path>[\w./-]+\.py):(?P<start>\d+)(?:-(?P<end>\d+))?$", cite)
    if match:
        return (match.group("path"), "line",
                (int(match.group("start")), int(match.group("end") or match.group("start"))))
    head, _sep, anchor = cite.partition("#")
    return head, "anchor", anchor


def _candidate_ok(root, rel, kind, tail):
    path = root / rel
    if kind == "symbol":
        return _defines_exactly_once(path, tail)
    if kind == "line":
        start, end = tail
        count = _line_count(path)
        return 0 < start <= count and end <= count
    if tail.isdigit():
        return int(tail) <= _line_count(path)
    return _defines_exactly_once(path, tail)


def _cite_is_live(root, cite, candidates):
    """Does this citation still point at content that exists -- checked against the file it resolves to."""
    _head, kind, tail = _split_cite(cite)
    return any(_candidate_ok(root, cand, kind, tail) for cand in candidates)


def _ledger_key(rel, cite):
    """The shape the exemption ledger is keyed by: citing file, target file, tail -- never the whole
    cite, because writing a whole cite inside this file would add it to the population under test."""
    head, kind, tail = _split_cite(cite)
    if kind == "line":
        tail_key = "%d-%d" % tail if tail[0] != tail[1] else str(tail[0])
    else:
        tail_key = str(tail)
    return (rel, head, tail_key)


def test_own_code_line_cites_point_at_bytes_that_are_still_there(module):
    """Every number written into our own prose has to still exist in the file it names.

    The own-prose population -- our code, our checks, and the root-level documents -- is dense evidence
    commentary: a cite spanning
    dozens of lines in ``canonical_store`` names a *region*, so swapping each cite for the enclosing
    symbol would lose which part of the function the sentence is about. What cannot be allowed is
    silence -- a cite whose line has scrolled past the end of its file reads exactly like a live one.
    This node enumerates the tracked tree itself (never a hand-listed file set) and accepts a basename
    that is ambiguous -- most of these name two tracked files, ours and a frozen source copy -- as long
    as *some* candidate still has that line, because demanding a unique answer today would flag the
    whole population instead of the rot.
    """
    files = [row for row in module.tracked_files()
             if row.startswith(("scripts/", "tests/", "backend/", "domains/work/"))
             or ("/" not in row and row.endswith((".md", ".toml")))
             or (row.startswith("docs/") and "/" not in row[len("docs/"):])]
    assert len(files) > 100, "the own-code population collapsed: %d files" % len(files)

    by_name: dict[str, list[str]] = {}
    for rel in module.tracked_files():
        by_name.setdefault(pathlib.PurePosixPath(rel).name, []).append(rel)

    seen, broken, exempt_hits, frozen = set(), [], set(), []
    for rel in files:
        try:
            text = (TARGET_ROOT / rel).read_text(encoding="utf-8", errors="replace")
        except (OSError, UnicodeDecodeError):
            continue
        for number, line in enumerate(text.splitlines(), 1):
            for cite in CITE_IN_TEXT.findall(line):
                seen.add((rel, cite))
                head, kind, tail = _split_cite(cite)
                if _ledger_key(rel, cite) in SYNTHETIC_LOCATIONS:
                    exempt_hits.add(_ledger_key(rel, cite))
                    continue
                if (TARGET_ROOT / head).is_file():
                    candidates = [head]
                else:
                    candidates = by_name.get(pathlib.PurePosixPath(head).name, [])
                if not candidates:
                    # an example or a sandbox fixture: no tracked byte of ours to have drifted away
                    continue
                if not _cite_is_live(TARGET_ROOT, cite, candidates):
                    # a migration-map identity key names a file in the SOURCE repository's layout; it is
                    # a row's id, not a claim about where our code lives
                    if "source_key" in line and cite.startswith(FOREIGN_SOURCE_PREFIXES):
                        continue
                    where = "%s:%d %s -> 候选文件里已经没有这个位置" % (rel, number, cite)
                    if module.owner_of(rel, module.ledger_targets()) in UNEDITABLE_CUSTODY:
                        frozen.append((rel, cite, where))
                    else:
                        broken.append(where)

    # a dead cite inside bytes we may not rewrite is not a task to rewrite them: that is how a green
    # test ends up buying itself a DECLARED_REWORK violation. It is named here instead, and the list is
    # empty because the one such cite in the tree points outside the tracked tree and is never checked.
    unexpected_frozen = [row for row in frozen if (row[0], row[1]) not in FROZEN_DEAD_CITES]
    assert not unexpected_frozen, (
        "冻结字节里出现新的坏引用，只能走具名返工声明 + 台账补采，不能改写复制件：%s"
        % [row[2] for row in unexpected_frozen[:6]])
    dead_frozen = sorted(key for key in FROZEN_DEAD_CITES
                         if key not in {(row[0], row[1]) for row in frozen})
    assert not dead_frozen, "冻结件的坏引用登记已不再成立：%s" % dead_frozen

    dead = sorted(key for key in SYNTHETIC_LOCATIONS if key not in exempt_hits)
    assert not dead, "具名豁免已不再被引用，留着会掩护下一个真损坏：%s" % dead
    assert not broken, "本仓散文里的引用不再指向存在的内容：\n" + "\n".join(broken[:12])


#: Register cells whose published anchor is deliberately not a live location. Same data file, keyed the
#: same way as the prose section -- (register, target file, tail) -- so naming an exception never adds a
#: fresh cite to the very population the prose guard scans.
REGISTER_ANCHOR_EXEMPTIONS = _ledger("register_anchors", "register", "target", "tail")


def test_published_register_anchors_point_at_content_that_is_still_there(module):
    """Every cite a register *publishes* is checked against the tree, not just the ones in our prose.

    The location and evidence columns carry anchors for non-Python targets too --
    ``apps/workbench/shell.ts:346``, a project baseline, ``.ui-reference/.../routes.ts:13`` --
    and the register's Python-only anchor grammar never resolved any of them. A cite that has scrolled past
    the end of its file, or that names two tracked files, prints exactly like a trustworthy one, which is
    why this is a gate rather than a report. The counts are not restated here on purpose -- they move with
    every register publish, and a number copied into a docstring is a number nobody re-derives.
    """
    report = module.register_cite_liveness()
    summary = report["summary"]
    # the exemption ledger is data about cites, not a register publishing an implementation location:
    # scanning it finds the dead anchor it declares and asks for a declaration of that declaration
    ledger_rel = pathlib.Path(module.EXEMPTIONS).relative_to(module.REPO_ROOT).as_posix()
    assert ledger_rel not in {rel for rel, _column, _number, _value in module.register_cells()}, (
        "豁免清单被当成登记表扫了：%s 里那条具名死锚点会在自己的文本里再要一条声明，"
        "这种回归不是发现缺陷，是制造无穷" % ledger_rel)
    # the enumerated face must be the whole register set, not a list of files someone remembered
    import subprocess

    listed = subprocess.check_output(["git", "ls-files", "-z", "--", "migration", "config"],
                                     cwd=module.REPO_ROOT, text=True, encoding="utf-8")
    expected = {name for name in listed.split(chr(0)) if name.endswith((".json", ".csv"))}
    cells = list(module.register_cells())
    observed = {rel for rel, _column, _number, _value in cells}
    assert (expected - {ledger_rel}) <= observed
    assert summary["cells"] == len(cells) > 0, summary
    seen = set()
    unexpected = []
    for failure in report["failures"]:
        register = failure["cell"].split(":", 1)[0]
        key = _ledger_key(register, failure["anchor"])
        seen.add(key)
        if key not in REGISTER_ANCHOR_EXEMPTIONS:
            unexpected.append("%s %s -> %s" % (failure["cell"], failure["anchor"], failure["why"]))
    assert not unexpected, "登记里发布了不再成立的锚点：\n" + "\n".join(unexpected[:8])
    dead = sorted(key for key in REGISTER_ANCHOR_EXEMPTIONS if key not in seen)
    assert not dead, "登记锚点豁免已不再被引用，留着会掩护下一个真损坏：%s" % dead
    # both shapes must be inside the face, or a whole class of cites is checked by name only
    shapes = {"symbol": 0, "line": 0}
    for rel, column, number, value in cells:
        shapes["symbol"] += len(module.SYMBOL_ANCHOR.findall(value))
        shapes["line"] += len(module.ANY_ANCHOR.findall(value))
    assert summary["anchors"] == sum(shapes.values())
    assert shapes["symbol"] > 0 and shapes["line"] > 0, (
        "登记锚点的一种形态没有真正进入检查面：%s" % shapes)


def test_the_account_name_survives_only_where_it_is_accounted_for(module):
    """#16's end state, as a gate: outside the byte-frozen inputs, one file may carry the account name.

    The delivered task packs and the migrated copies hold the account name by nature (they are records of
    another machine's run), and rewriting them would be editing source evidence. Everything else is ours,
    and after this round it is exactly one register -- ``config/adapter-registry.json``, four probed
    absolute paths, guarded elsewhere by the rule that a machine path must still sit next to
    未探测/未合格. A new file that spells the account name here is a leak, not a stylistic choice, so the
    permitted set is a named subset rather than a size threshold. On another machine -- same repo,
    different username -- the set is legitimately empty, which is why the claim is "no new files" plus a
    count check on the one file that is allowed, not an equality against this box's account name.
    Both shapes are swept now -- the standalone token *and* the whole machine path, because the path rule
    is case-insensitive and a lowercase spelling inside our own test fixtures stayed invisible to the
    token-only version of this guard. One cloud OS role-token collision is accounted for by an
    exact static ledger of reviewed file digests and positions; genuine paths and new hits remain errors.
    """
    account = module.account_name()
    assert account, "Cannot determine OS account; refuse to certify its absence."
    claimed = module.ledger_targets()
    token = re.compile(r"(?<![A-Za-z0-9_.\-/])" + re.escape(account) + r"(?![A-Za-z0-9_.\-/])")
    path_rule = module.machine_path_rule(account)
    frozen_custody = {"frozen_source_input", "migrated_copy", "append_only_history"}
    found = {}
    found_paths = {}
    for rel in module.tracked_files():
        if module.owner_of(rel, claimed) in frozen_custody:
            continue
        text = module.read_tracked_text(TARGET_ROOT / rel)
        if text is None:
            continue
        matches = list(token.finditer(text))
        paths = len(path_rule.findall(text))
        hits = len(matches)
        if hits and account == 'a' + 'gent' and rel in _BUSINESS_TOKEN_COLLISIONS and not paths:
            try:
                raw = (TARGET_ROOT / rel).read_bytes()
            except OSError:
                raw = b''  # fail closed if the exact bytes cannot be checked
            if _audited_role_collision(account, rel, raw, text, matches, paths):
                hits = 0
        if hits:
            found[rel] = hits
        if paths:
            found_paths[rel] = paths
    # A colliding role name has no probed machine paths in this audited checkout.
    # On every other account preserve the original registered-path exception.
    allowed = set() if account == 'a' + 'gent' else {"config/adapter-registry.json"}
    assert set(found) <= allowed, (
        "本仓可自修部分里出现了带本机账号名的新文件：%s" % sorted(found.items()))
    assert set(found_paths) <= allowed, (
        "本仓可自修部分里出现了带本机绝对路径的新文件（小写拼法也算，路径形态本来就是大小写无关的）："
        "%s" % sorted(found_paths.items()))
    # the one permitted file is permitted only while it still carries what the other guard recognises:
    # probed absolute paths sitting next to 未探测/未合格. Two accounts, one box -- on another machine the
    # set is legitimately empty, so this is a subset claim, not an equality against this box's username.
    if "config/adapter-registry.json" in found:
        assert found["config/adapter-registry.json"] == 4, (
            "那格注册表带的账号名数量变了，相邻性规则覆盖的就不再是同一批字节：%s" % found)


def test_our_own_audit_history_is_now_inside_the_face_but_the_source_records_are_not(module):
    """#36: widening has to be a measured boundary, not a slide into other people's trees.

    ``docs/`` at its first level is our own writing, so its cites are claims about *this* repository and
    they get recomputed now -- 73 of them in the audit entry, and the two that no longer resolve are the
    history quoting the anchor it was correcting, declared rather than edited. ``docs/history/`` stays out:
    measured there are 1170 cites with 23 that do not resolve and 130 that name no tracked file at all,
    because those records describe *another repository's* tree. Judging them against our line numbers would
    print a verdict true of neither, so the boundary is drawn where the measurement says it is.
    """
    report = module.own_cite_liveness()
    rows = {row["file"]: row for row in report["by_file"]}
    assert "docs/CODEX-AUDIT-ENTRY.md" in rows, "审计史又回到没人重算的状态：%s" % sorted(rows)[:6]
    assert rows["docs/CODEX-AUDIT-ENTRY.md"]["cites"] >= 70, rows["docs/CODEX-AUDIT-ENTRY.md"]
    history = [row for row in report["broken"] if row["citing"] == "docs/CODEX-AUDIT-ENTRY.md"]
    assert history, "审计史里没有一条坏引用了，那条具名声明就成了掩护下一次损坏的空位"
    for row in history:
        assert row["custody"] in UNEDITABLE_CUSTODY, row
        assert (row["citing"], row["cite"]) in FROZEN_DEAD_CITES, (
            "冻结/append-only 字节里出现了未声明的坏引用，只能具名，不许改写：%s" % row)
    assert not any(rel.startswith("docs/history/") for rel in rows), (
        "面滑进了来源记录：那里的引用说的是来源仓的行号，判ours的字节只会得到一个两头都不真的结论")

    verdict = module.own_cite_verdict(report, module.load_exemptions())
    assert verdict["clean"], "现算判据不再干净：%s" % verdict["violations"][:3]
    assert verdict["allowed"] == len(SYNTHETIC_LOCATIONS) + len(FROZEN_DEAD_CITES), verdict


def test_a_check_mode_must_be_able_to_fail(module, tmp_path, capsys):
    """#37: a mode that prints a document and always exits 0 turns "I ran it" into a false green.

    The verdict is now the exit code: violations (a broken cite outside the ledger, or a frozen one that
    was never declared) and stale allowances both make it non-zero, a missing ledger is a refusal rather
    than an empty list, and a passing run stays zero. Each of those is a separate way the old version
    could have looked like a gate while deciding nothing.
    """
    real = json.loads(LEDGER_PATH.read_text(encoding="utf-8-sig"))

    def write(document, name):
        path = tmp_path / name
        path.write_text(json.dumps(document, ensure_ascii=False), encoding="utf-8", newline="\n")
        return str(path)

    assert module.main(["--check-own-cites", "--exemptions", write(real, "ok.json")]) == 0, \
        capsys.readouterr().out[-200:]

    missing_one = json.loads(json.dumps(real))
    missing_one["own_prose"] = missing_one["own_prose"][1:]
    assert module.main(["--check-own-cites", "--exemptions", write(missing_one, "short.json")]) == 1, (
        "有一条真损坏不在清单里，判据必须非 0")

    stale = json.loads(json.dumps(real))
    stale["own_prose"].append({"citing": "scripts/nonexistent_witness.py", "target": "backend/v1.py",
                               "tail": "1", "why": "这条永远不会被命中，留着就是掩护下一次损坏"})
    assert module.main(["--check-own-cites", "--exemptions", write(stale, "stale.json")]) == 1, (
        "清单里有一条不再成立的豁免却仍然算干净，它会在下一次真损坏时顶上去")

    with pytest.raises(SystemExit) as abort:
        module.load_exemptions(tmp_path / "absent.json")
    assert "MEASUREMENT_LEDGER_ABSENT" in str(abort.value), (
        "清单缺失时返回空集合等于允许一切损坏；这里必须是具名拒绝")

    register_stale = json.loads(json.dumps(real))
    register_stale["register_anchors"].append({"register": "migration/nowhere.csv",
                                               "target": "backend/v1.py", "tail": "1",
                                               "why": "登记侧同样的空位测试"})
    assert module.main(["--check-register-cites",
                        "--exemptions", write(register_stale, "reg.json")]) == 1, (
        "登记模式的清单里有过期豁免也算干净，它同样是装饰而不是判据")


def test_the_producer_and_this_guard_reach_the_same_verdict_on_the_same_cites(module):
    """Two implementations of one rule, or the agreement is worthless.

    ``own_cite_liveness`` is the instrument a reader can re-run; the walk above is written separately so
    neither one is the only witness. If they disagree -- over the enumerated face, over what counts as
    outside the tracked tree, or over which cites are broken -- then at least one is wrong, and the number
    the audit entry quotes would be a claim about one piece of code rather than a fact about the
    repository. The shared ledger is asserted to be exactly the broken set (our own edits *and* the
    declared dead cites in frozen bytes), so a new broken cite can only be silenced by naming it there
    with a reason.
    """
    report = module.own_cite_liveness()
    tool_broken = {_ledger_key(row["citing"], row["cite"]) for row in report["broken"]}
    allowed = set(SYNTHETIC_LOCATIONS) | {_ledger_key(citing, cite)
                                          for citing, cite in FROZEN_DEAD_CITES}
    assert tool_broken == allowed, (
        "工具与守卫认定的损坏集合不一致，工具多出：%s；守卫多出：%s"
        % (sorted(tool_broken - allowed), sorted(allowed - tool_broken)))

    own_files = [row for row in module.tracked_files()
                 if row.startswith(("scripts/", "tests/", "backend/", "domains/work/"))
                 or ("/" not in row and row.endswith((".md", ".toml")))
                 or (row.startswith("docs/") and "/" not in row[len("docs/"):])]
    assert report["summary"]["files"] == len(own_files), (
        "两侧的枚举面不同：工具 %s vs git ls-files %s"
        % (report["summary"]["files"], len(own_files)))
    independent = {rel: CITE_IN_TEXT.findall(
        (TARGET_ROOT / rel).read_text(encoding="utf-8", errors="replace")) for rel in own_files}
    assert report["summary"]["cites"] == sum(len(v) for v in independent.values()), (
        "两侧识别出的引用条数不一致，正则已经分叉")
    # the same rule written twice has to agree file by file, not merely in total: a face that lost one
    # file and gained another would still add up
    assert [row["file"] for row in report["by_file"]] == sorted(k for k, v in independent.items() if v), (
        "逐件清单与本守卫独立数出的文件集不同")
    assert report["summary"]["files_with_cites"] == len([v for v in independent.values() if v]), (
        "带引用的文件数与独立枚举不符：%s vs %s"
        % (report["summary"]["files_with_cites"], len([v for v in independent.values() if v])))
    shapes = {"symbol": 0, "line": 0, "anchor": 0}
    for cites in independent.values():
        for cite in cites:
            shapes[_split_cite(cite)[1]] += 1
    assert report["by_shape"] == shapes, (
        "形态分列与本守卫独立分类的结果不同，两侧对同一句话的判读已经分叉：%s vs %s"
        % (report["by_shape"], shapes))
    assert report["summary"]["broken"] == len(report["broken"]), "摘要与明细自相矛盾"
    assert report["summary"]["outside_tracked_tree"] > 0, (
        "示例与沙箱件这一类本来就该存在，为 0 说明枚举面收窄了")


# Reviewed on the immutable fusion commit; never generated or expanded by the test itself.
# Each tuple pins the original file bytes and every audited one-based match position.
_BUSINESS_TOKEN_COLLISIONS = {'SECURITY.md': ('89a79f9b6ab1e34cbecc87f8a0d45c2f936cdbd18e89fac7e8e28896fea3ae84', ((13, 40),)),
 'backend/core/human_gate.py': ('8bbe181a5fe2e5db647c65e725711d61cd728762891d5b776b92d546d42c225f',
                                ((6, 19), (48, 4), (49, 21), (74, 55))),
 'backend/core/observer_activity.py': ('02de4ea058eac8c37aa616c07cd7979464b8231d96eaef6d5904904b750b6fb0',
                                       ((37, 54), (40, 19), (42, 46), (65, 61))),
 'backend/core/unified_store.py': ('5f1f329581722ae802fe78d0a9f58ff996bcb6e59c816dd80bef1286aee039c9', ((991, 33),)),
 'backend/v1.py': ('7312be75f1f12262304a3474c0648bb090ffeadadb3bed6da15c307c48478a9c', ((28, 62), (2555, 41))),
 'backend/workspace.py': ('fa36168425c01e9dabaa572e78209cd0d00421ee3611864b0fc5405ed729c867', ((32, 53),)),
 'config/adapter-registry.json': ('c6802a2050dbc51b5a34d9f56d9aef4a03ac24fc9ce5019bdf4bbed79a04512e', ((350, 25),)),
 'config/capability-matrix.json': ('134529b8df058b1ed1f3d9167ea77b13ab278201ba812746834790974bb90ec4', ((197, 16),)),
 'config/software-registry.json': ('c5ff87af3f635e6ca7932c15c3b7ff0e4faf1f1d600a32fceb4fcfd9fac76d5d', ((34, 33),)),
 'docs/CODEX_REWORK_ITEMS_F01-F10.md': ('d893083bef0e3c0ba2f077fe96eb7ce65760d9399794ebe0f9dbedb62d49bf25',
                                        ((62, 18),)),
 'docs/aiwork-v3-desktop-reference/README.md': ('09f4333d4a1ec6e33962e610ac342253d9ffdd5ec51d998a61d25501275bd42b',
                                                ((42, 413),)),
 'domains/work/orchestration/adapter_capability_projection.py': ('92c00bc7103e2cc62d1626cccd46535e6cbb8a3c3be39936faf18769b968c69e',
                                                                 ((331, 92),)),
 'domains/work/orchestration/git_collector.py': ('daba495ca5ff6b218d7d96d2193fee0f3362323b89cdc5fbce8ec1d04af1748c',
                                                 ((7, 42),)),
 'domains/work/orchestration/process_collector.py': ('efb5ddcbaac5495d74da2080e56002565e241a6e04a5bca81d24b261865c0e85',
                                                     ((7, 33), (65, 35))),
 'migration/audit-item-closure.csv': ('b96a3f47279fc889212a25f7aa5ee38fb9c0c63e573eae3ca71b4f3c85bec437',
                                      ((56, 18), (58, 184))),
 'migration/task-acceptance.csv': ('ba1d739d40002b9635105697470ff0f432992f5ee7c4258c74103163655df499', ((29, 235),)),
 'scripts/build_audit_item_closure.py': ('234e0b2f144600b0d27ca8ca037363baea635314bd8be85a90db5f3724822f3f',
                                         ((247, 29),)),
 'scripts/build_task_acceptance_register.py': ('c8affb2c6c7ef0db6b1a2b965a84ccd29e7818fb029fb9df581bbcc8e9505418',
                                               ((206, 43),)),
 'scripts/build_unregistered_adjudications.py': ('57b882a460abc78b573fb4d2bdbbe614486c37e2a27f695ac0a2a72eb080ffb9',
                                                 ((8, 53), (30, 79))),
 'scripts/check_project_current.py': ('84f60c5f281b5995c852ccfaecdb849f7342e079236c2d02750856a769cedf1f',
                                      ((6, 42), (454, 35))),
 'scripts/migrate_business_data.py': ('44fca50b2e74ea159a5394702f878dc731202a1c65cb966ce41e0128bdbc25e2',
                                      ((93, 37), (190, 28))),
 'scripts/migrate_work_modules.py': ('b588be67933b0bc3e65d64071296b6270b2e5d8eb338bc2ef1f51b5f812f6ffc', ((18, 56),)),
 'scripts/probe_full_surface.py': ('be7d077af040304d7c25af515808372bbf22dd314cae9fd49a9b8c103c5f99f8', ((691, 50),)),
 'tests/unified/test_resource_process_restart.py': ('77066e3f6ccad3f93d79bbd9187845fe7a811e4ee3555100bb4ef00f699a0590',
                                                    ((38, 64),)),
 'tests/unified/test_v04_design_loop.py': ('2e907d8044266bfde5d3e6a50bb48acd9b056cb8c28d9a0900f442636adde53b',
                                           ((175, 10),
                                            (176, 13),
                                            (178, 26),
                                            (179, 27),
                                            (180, 12),
                                            (180, 65),
                                            (554, 9),
                                            (625, 13),
                                            (626, 48),
                                            (626, 84),
                                            (628, 27),
                                            (629, 69),
                                            (634, 51),
                                            (1737, 84),
                                            (1756, 31),
                                            (1778, 33))),
 'tests/unified/test_v11_audit_rework.py': ('fc783b129f7605644a217ccaf3af3bc0a4df1552f9a735939d158e9713dfcb6d',
                                            ((516, 18),
                                             (517, 24),
                                             (1371, 10),
                                             (1967, 9),
                                             (1973, 28),
                                             (1973, 67),
                                             (1973, 75),
                                             (1987, 66),
                                             (1995, 35),
                                             (1998, 74),
                                             (1998, 82))),
 'tests/unified/test_v12_data_migration.py': ('e2425d5f2951d4a753d3d4db67f4082a68b7c7c8e6f8e2a76720bace9ec2f44c',
                                              ((282, 54),)),
 'tests/unified/test_v29_top_level_entry.py': ('f1c108986bcd554c463580202a909ff522852f15bcf6e8523b0b12fc56b80b7f',
                                               ((5, 24),)),
 'tests/unified/test_v31_independence_cut.py': ('312db28270cccd14f0a9dfb3ae9063479f52abc2f90232325f00f9e1d0764912',
                                                ((95, 33),))}



def _audited_role_collision(account, rel, raw, text, matches, paths):
    import hashlib
    if account != 'a' + 'gent' or paths or rel not in _BUSINESS_TOKEN_COLLISIONS:
        return False
    expected, coordinates = _BUSINESS_TOKEN_COLLISIONS[rel]
    if hashlib.sha256(raw).hexdigest() != expected:
        return False
    if raw.decode("utf-8", errors="replace").replace("\r\n", "\n").replace("\r", "\n") != text:
        return False
    actual = tuple((text.count("\n", 0, hit.start()) + 1,
                    hit.start() - text.rfind("\n", 0, hit.start())) for hit in matches)
    return actual == coordinates


def test_role_token_collision_is_exact_and_never_exempts_identity(module, monkeypatch):
    import hashlib
    account = 'a' + 'gent'
    pattern = re.compile(r"(?<![A-Za-z0-9_.\-/])" + re.escape(account) + r"(?![A-Za-z0-9_.\-/])")
    raw = ("Role " + account + " must not sign.\n").encode("utf-8")
    rel = "synthetic-role-fixture.txt"
    monkeypatch.setitem(_BUSINESS_TOKEN_COLLISIONS, rel, (hashlib.sha256(raw).hexdigest(), ((1, 6),)))
    def audited(blob=raw, *, name=rel, paths=0, principal=account, text=None):
        value = blob.decode("utf-8") if text is None else text
        return _audited_role_collision(principal, name, blob, value, list(pattern.finditer(value)), paths)
    assert audited()
    assert not audited(name="unknown-role-fixture.txt")
    assert not audited(raw + ("username = '" + account + "'\n").encode())
    same_position = raw.replace(b"Role", b"User")
    assert len(list(pattern.finditer(same_position.decode()))) == 1
    assert not audited(same_position)
    assert not audited(text=same_position.decode())
    assert not audited(paths=1)
    assert not audited(principal="different-local-account")
    rule = module.machine_path_rule(account)
    for identity_path in ("/home/" + account + "/work", "C:/Users/" + account.upper() + "/work",
                          "Users/" + account + "/Temp/work"):
        assert rule.findall(identity_path)
        assert not audited(paths=len(rule.findall(identity_path)))
