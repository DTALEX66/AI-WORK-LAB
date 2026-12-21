# SPDX-License-Identifier: MIT
"""``python -m backend`` — the AI-WORK-LAB unified local backend entry.

The service reads its launcher token from stdin, or generates an in-memory token
in personal --workbench mode. It binds loopback only and prints the listening
address without credentials.
"""
from __future__ import annotations

import argparse
import json
import re
import secrets
import sys
import threading
from pathlib import Path

from backend.app import build_server
from backend.core import runtime_origin
from backend.workspace import WorkspaceRefused, init as init_workspace


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="AI-WORK-LAB unified local backend")
    parser.add_argument("--workspace", default=str(Path(__file__).resolve().parents[1] / "workspace"),
                        help="workspace root (runtime state lives in its .project-local)")
    parser.add_argument("--port", type=int, default=0, help="loopback port (0 = pick a free one)")
    parser.add_argument("--workbench", action="store_true",
                        help="start the personal workbench with a same-origin local browser session")
    parser.add_argument("--init", action="store_true",
                        help="create the workspace marker and exit; never overwrites an existing one")
    parser.add_argument("--require-installed", action="store_true",
                        help="refuse to start unless this process is running the INSTALLED "
                             "package; a source checkout is refused with a named reason "
                             "instead of starting quietly")
    args = parser.parse_args(argv)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    repo_root = Path(__file__).resolve().parents[1]
    if args.init:
        # Initialising needs no service token: it is the step a user runs *before* a launcher
        # exists, and it writes one marker file or nothing at all.
        try:
            print(json.dumps(init_workspace(Path(args.workspace), repo_root)), flush=True)
        except WorkspaceRefused as refused:
            print(json.dumps(refused.as_payload()), flush=True)
            return 2
        return 0
    # Which copy of this code is running is a fact the launcher has to be able
    # to state, because `python -m backend` from inside a source checkout loads
    # the source: the service starts, the port binds, the routes answer, and the
    # bundle served is the checkout's rather than the wheel's. The verdict is
    # read before the server is built, so `--require-installed` can refuse
    # rather than start and be discovered later by a reader.
    origin = runtime_origin.observe()
    if args.require_installed and origin["runtime_origin"] != runtime_origin.PACKAGED:
        print(json.dumps({
            "status": "ERROR",
            "reason": "RUNTIME_NOT_INSTALLED",
            "runtime_origin": origin["runtime_origin"],
            "package_root": origin["package_root"],
            "git_tracked": origin["git_tracked"],
            "install_metadata": origin["install_metadata"],
            "cwd": origin["cwd"],
            "basis": origin["basis"],
            "detail": "this process is not running the installed package; start it from a "
                      "directory that is not a source checkout, or drop --require-installed",
        }, ensure_ascii=False), flush=True)
        return 3
    if not args.workbench and sys.stdin.isatty():
        print(json.dumps({"status": "ERROR",
                          "reason": "SERVICE_REQUIRES_LAUNCHER_STDIN"}), flush=True)
        return 2
    token = secrets.token_hex(32) if args.workbench else sys.stdin.readline(66).rstrip("\r\n")
    if not re.fullmatch(r"[0-9a-f]{64}", token):
        print(json.dumps({"status": "ERROR", "reason": "INVALID_SERVICE_TOKEN"}), flush=True)
        return 2
    try:
        httpd, context = build_server(Path(args.workspace), token, args.port,
                                      local_session=args.workbench)
    except WorkspaceRefused as refused:
        print(json.dumps(refused.as_payload()), flush=True)
        return 2
    print(json.dumps({"status": "LISTENING", "host": "127.0.0.1", "port": httpd.server_port,
                      "runtime_origin": origin["runtime_origin"],
                      "package_root": origin["package_root"],
                      "bundle_origin": runtime_origin.bundle_origin(),
                      **({"workbench": f"http://127.0.0.1:{httpd.server_port}/workbench#/dashboard"}
                         if args.workbench else {}),
                      "workspace": str(Path(args.workspace).resolve()),
                      "reconciled_attempts": len(context["reconciled"]),
                      "unified_store": str(context["unified"].path)}), flush=True)
    # Serving runs in a worker thread so this process can probe its own loopback
    # port from a separate one and record what it saw: "the HTTP surface answers"
    # becomes an observation with an exit code, not a constant in the catalog.
    serving = threading.Thread(target=httpd.serve_forever, daemon=True)
    serving.start()
    stopping = threading.Event()
    try:
        from backend.core import probes
        probes.run_http_probe(context["api"],
                              base_url="http://127.0.0.1:" + str(httpd.server_port),
                              port=httpd.server_port, token=token)
    except Exception as exc:  # noqa: BLE001 - a failed probe is recorded, never fatal
        print(json.dumps({"status": "PROBE_FAILED", "reason": type(exc).__name__}), flush=True)
    try:
        stopping.wait()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.shutdown()
        context["unified"].close()
        context["work"].close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
