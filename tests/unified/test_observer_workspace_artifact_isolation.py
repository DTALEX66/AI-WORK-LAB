"""Real two-workspace loopback Observer: artifact enumeration must match range boundary."""
from contextlib import contextmanager
from pathlib import Path
import json
import secrets
import threading
import urllib.request
from urllib.parse import urlencode
from concurrent.futures import ThreadPoolExecutor
from backend.app import build_server
from domains.work.control import composition_root


@contextmanager
def serve(workspace):
    workspace.mkdir()
    (workspace / "AGENTS.md").write_text("# isolated test workspace", encoding="utf-8")
    token = secrets.token_hex(32)
    httpd, context = build_server(workspace, token, 0)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    def get(path):
        request = urllib.request.Request(
            f"http://127.0.0.1:{httpd.server_port}" + path,
            headers={"Authorization": "Bearer " + token})
        with urllib.request.urlopen(request, timeout=30) as response:
            assert response.status == 200
            return json.load(response)
    try:
        yield get, context
    finally:
        httpd.shutdown()
        httpd.server_close()
        thread.join(5)
        context["unified"].close()
        context["work"].close()


def names(get, root):
    rows = get("/api/work/observer/snapshot").get("artifactHandles", [])
    assert rows
    assert all(Path(row["handle"]).is_relative_to(root) for row in rows)
    return {Path(row["handle"]).name for row in rows}


def test_real_http_two_workspaces_keep_cache_and_range_isolated(tmp_path):
    a, b = (tmp_path / key for key in ("A", "B"))
    composition_root.clear_artifact_handles_cache()
    try:
        with serve(a) as (get_a, context_a), serve(b) as (get_b, context_b):
            pa = a / ".project-local/artifacts/a-only.txt"
            pb = b / ".project-local/runs/full-surface/run1/b-only.txt"
            for path, data in ((pa, "AAAA fixed"), (pb, "BBBB fixed")):
                path.parent.mkdir(parents=True)
                path.write_text(data, encoding="utf-8")
            sa = context_a["work"].store._conn.total_changes
            sb = context_b["work"].store._conn.total_changes
            assert names(get_a, a) == {"a-only.txt"}
            assert names(get_b, b) == {"b-only.txt"}
            assert names(get_a, a) == {"a-only.txt"}
            with ThreadPoolExecutor(max_workers=2) as executor:
                one = executor.submit(names, get_a, a)
                two = executor.submit(names, get_b, b)
                assert one.result() == {"a-only.txt"}
                assert two.result() == {"b-only.txt"}
            query = "/api/work/observer/evidence-range?" + urlencode(
                {"handle": str(pa), "offset": 0, "limit": 4})
            assert get_a(query)["status"] == "OK"
            refused = get_b(query)
            assert refused["reason_code"] == "OUT_OF_BOUNDARY"
            assert refused["content"] is None
            assert context_a["work"].store._conn.total_changes == sa
            assert context_b["work"].store._conn.total_changes == sb
    finally:
        composition_root.clear_artifact_handles_cache()


def test_standalone_projection_retains_repo_default():
    composition_root.clear_artifact_handles_cache()
    try:
        rows, summary, reason = composition_root._build_artifact_handles_projection(force=True)
        if rows is not None:
            assert all(Path(row["handle"]).is_relative_to(composition_root._ROOT) for row in rows)
        assert reason is None or rows is None
    finally:
        composition_root.clear_artifact_handles_cache()
