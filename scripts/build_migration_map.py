# SPDX-License-Identifier: MIT
"""Report retirement of the historical migration map generator."""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import source_roots  # noqa: E402

WORK_SOURCE_ROOT = source_roots.work_root()
DESIGN_SOURCE_ROOT = source_roots.design_root()


def main() -> int:
    print(json.dumps({"error": "SOURCE_REPO_ABSENT", "verdict": "REFUSED",
                      "absent": ["work", "design"], "writes": 0}))
    return 3


if __name__ == "__main__":
    sys.exit(main())
