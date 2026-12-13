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
    serving = threading.Thread(target=httpd.serve_forever, daemon=True)
    stopping = threading.Event()
    try:
        print(json.dumps({"status": "LISTENING", "host": "127.0.0.1", "port": httpd.server_port,
                          **({"workbench": f"http://127.0.0.1:{httpd.server_port}/workbench#/dashboard"}
                             if args.workbench else {}),
                          "workspace": str(Path(args.workspace).resolve()),
                          "reconciled_attempts": len(context["reconciled"]),
                          "unified_store": str(context["unified"].path)}), flush=True)
        # Serving runs in a worker thread so this process can probe its own loopback
        # port from a separate one and record what it saw: "the HTTP surface answers"
        # becomes an observation with an exit code, not a constant in the catalog.
        serving.start()
        try:
            from backend.core import probes
            probes.run_http_probe(context["api"],
                                  base_url="http://127.0.0.1:" + str(httpd.server_port),
                                  port=httpd.server_port, token=token)
        except Exception as exc:  # noqa: BLE001 - a failed probe is recorded, never fatal
            print(json.dumps({"status": "PROBE_FAILED", "reason": type(exc).__name__}), flush=True)
        # A bare Event.wait() can prevent Ctrl+C delivery on Windows Python 3.13.
        while not stopping.wait(timeout=0.25):
            pass
    except KeyboardInterrupt:
        pass
    finally:
        if serving.ident is not None:
            httpd.shutdown()
        httpd.server_close()
        context["api"].close_review_jobs()
        context["unified"].close()
        context["work"].close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
