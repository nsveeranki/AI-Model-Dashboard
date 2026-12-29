#!/usr/bin/env python3
"""
Daily AI Model Tracker agent.

Collects live model specs, pricing, benchmarks, and official page status from:
  1. OpenRouter public API (no API key required)
  2. Artificial Analysis API v2 (optional — set AA_API_KEY env var / GitHub secret)
  3. Official company release & docs pages (link health + metadata date fallback)

Writes two JSON files on every run:
  - data/latest.json                               — live dataset read by the website
  - data/snapshots/<mon>-<year>-DATA-SNAPSHOT.json — monthly log keyed by IST timestamp

Non-destructive: if a source fails, is rate-limited, or lacks a field, existing
verified values are preserved rather than overwritten with null.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

# Ensure scripts/ imports work regardless of current working directory
SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from merge import merge_models, sync_version_history  # noqa: E402
from sources.artificial_analysis import fetch_artificial_analysis_models  # noqa: E402
from sources.official_pages import check_official_pages  # noqa: E402
from sources.openrouter import fetch_openrouter_models  # noqa: E402

ROOT_DIR = SCRIPTS_DIR.parent
DATA_DIR = ROOT_DIR / "data"
LATEST_FILE = DATA_DIR / "latest.json"
SNAPSHOTS_DIR = DATA_DIR / "snapshots"

IST = timezone(timedelta(hours=5, minutes=30), name="IST")


def load_existing_latest() -> dict[str, Any]:
    if not LATEST_FILE.exists():
        print(
            f"Error: {LATEST_FILE} not found. Seed it before running the agent.",
            file=sys.stderr,
        )
        sys.exit(1)
    with LATEST_FILE.open("r", encoding="utf-8") as f:
        return json.load(f)


def get_snapshot_path(timestamp: datetime) -> Path:
    """Return data/snapshots/<mon>-<year>-DATA-SNAPSHOT.json for the IST month."""
    month_year = timestamp.strftime("%b-%Y").lower()
    return SNAPSHOTS_DIR / f"{month_year}-DATA-SNAPSHOT.json"


def write_json(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def run_agent(
    dry_run: bool = False,
    skip_pages: bool = False,
    offline: bool = False,
) -> None:
    now_ist = datetime.now(IST)
    timestamp_key = now_ist.isoformat(timespec="seconds")

    previous = load_existing_latest()
    existing_models = previous.get("models", [])
    existing_history = previous.get("versionHistory", {})

    openrouter_records: list[dict[str, Any]] = []
    aa_records: list[dict[str, Any]] = []
    page_results: dict[str, dict[str, Any]] = {}
    source_reports: dict[str, Any] = {}

    if offline:
        source_reports["mode"] = "offline"
        print("Running in --offline mode (skipping network collectors).")
    else:
        # 1. OpenRouter public catalog (no API key needed)
        try:
            openrouter_records, report = fetch_openrouter_models()
            source_reports["openrouter"] = report
            print(f"[openrouter] OK — fetched {report['count']} catalog entries")
        except Exception as exc:  # noqa: BLE001
            source_reports["openrouter"] = {
                "source": "openrouter",
                "ok": False,
                "error": str(exc)[:200],
            }
            print(f"[openrouter] WARN — {exc}")

        # 2. Artificial Analysis API v2 (optional via AA_API_KEY)
        aa_records, report = fetch_artificial_analysis_models()
        source_reports["artificial_analysis"] = report
        if report.get("ok"):
            print(f"[artificial_analysis] OK — fetched {report['count']} models")
        elif report.get("skipped"):
            print(f"[artificial_analysis] SKIP — {report['reason']}")
        else:
            print(f"[artificial_analysis] WARN — {report['reason']}")

        # 3. Official company release & docs pages
        if skip_pages:
            source_reports["official_pages"] = {
                "source": "official_pages",
                "ok": False,
                "skipped": True,
                "reason": "--skip-pages",
            }
            print("[official_pages] SKIP — --skip-pages")
        else:
            page_results, report = check_official_pages(existing_models)
            source_reports["official_pages"] = report
            print(
                f"[official_pages] checked {report['checked']} URLs — "
                f"{report['reachable']} reachable, {report['unreachable']} unreachable/blocked"
            )

    updated_models, changes = merge_models(
        existing_models=existing_models,
        openrouter_records=openrouter_records,
        aa_records=aa_records,
        page_results=page_results,
    )
    updated_history = sync_version_history(existing_history, updated_models)

    if changes:
        print(f"Detected {len(changes)} field update(s):")
        for line in changes:
            print(f"  - {line}")
    else:
        print("No model field changes detected.")

    latest_payload: dict[str, Any] = {
        "updatedAt": timestamp_key,
        "timezone": "IST",
        "source": "offline" if offline else "live-agent",
        "modelCount": len(updated_models),
        "sources": source_reports,
        "models": updated_models,
        "versionHistory": updated_history,
    }

    snapshot_path = get_snapshot_path(now_ist)
    if snapshot_path.exists():
        with snapshot_path.open("r", encoding="utf-8") as f:
            snapshot_data = json.load(f)
    else:
        snapshot_data = {}

    snapshot_data[timestamp_key] = {
        "sources": source_reports,
        "changes": changes,
        "models": updated_models,
        "versionHistory": updated_history,
    }

    if dry_run:
        print(f"[dry-run] Would write {LATEST_FILE.relative_to(ROOT_DIR)} ({len(updated_models)} models)")
        print(
            f"[dry-run] Would update {snapshot_path.relative_to(ROOT_DIR)} "
            f"(key {timestamp_key}; {len(snapshot_data)} entries)"
        )
        return

    write_json(LATEST_FILE, latest_payload)
    write_json(snapshot_path, snapshot_data)
    print(f"Saved {LATEST_FILE.relative_to(ROOT_DIR)}")
    print(f"Saved {snapshot_path.relative_to(ROOT_DIR)} ({len(snapshot_data)} entries)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the daily AI Model Tracker agent.")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Fetch and report changes without modifying JSON files.",
    )
    parser.add_argument(
        "--skip-pages",
        action="store_true",
        help="Skip checking official release/docs HTML pages.",
    )
    parser.add_argument(
        "--offline",
        action="store_true",
        help="Skip all network calls (validates merge + snapshot logic locally).",
    )
    args = parser.parse_args()
    run_agent(dry_run=args.dry_run, skip_pages=args.skip_pages, offline=args.offline)


if __name__ == "__main__":
    main()
