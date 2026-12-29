"""Safe, non-destructive merging between live source records and existing JSON data."""

from __future__ import annotations

import copy
import re
from typing import Any

# Fields updated from upstream sources when a valid non-null value is returned.
UPDATABLE_FIELDS = (
    "aaIndex",
    "costPerTask",
    "timeMin",
    "ttftSec",
    "inputPrice",
    "outputPrice",
    "cachePrice",
    "contextTokens",
    "contextLabel",
    "maxOutputLabel",
    "releaseDate",
)


def normalize_key(text: str) -> str:
    """Normalize model IDs/names for matching across OpenRouter, AA, and local data."""
    s = (text or "").lower().strip()
    # Drop provider namespace prefix like "anthropic/" or "openai/"
    if "/" in s:
        s = s.split("/", 1)[1]
    # Drop common display prefixes like "OpenAI: GPT-6.3"
    if ":" in s:
        s = s.split(":", 1)[1]
    return re.sub(r"[^a-z0-9]+", "", s)


def _build_lookup(records: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    index: dict[str, dict[str, Any]] = {}
    for rec in records:
        for field in ("id", "slug", "name"):
            raw = rec.get(field)
            if isinstance(raw, str) and raw.strip():
                k = normalize_key(raw)
                if k and k not in index:
                    index[k] = rec
    return index


def _match_record(
    model: dict[str, Any], lookup: dict[str, dict[str, Any]]
) -> dict[str, Any] | None:
    for field in ("apiId", "id", "name"):
        raw = model.get(field)
        if not isinstance(raw, str) or not raw.strip():
            continue
        k = normalize_key(raw)
        if k in lookup:
            return lookup[k]
    return None


def _apply_updates(
    target: dict[str, Any],
    incoming: dict[str, Any],
    source_name: str,
    fields: tuple[str, ...],
    changes: list[str],
    allow_overwrite_date: bool = False,
) -> None:
    for field in fields:
        new_val = incoming.get(field)
        if new_val is None:
            continue
        old_val = target.get(field)
        # Keep existing verified releaseDate unless missing or explicitly allowed
        if field == "releaseDate" and old_val and not allow_overwrite_date:
            continue
        if old_val != new_val:
            target[field] = new_val
            changes.append(
                f"{target['name']}: {field} {old_val!r} -> {new_val!r} ({source_name})"
            )


def merge_models(
    existing_models: list[dict[str, Any]],
    openrouter_records: list[dict[str, Any]],
    aa_records: list[dict[str, Any]],
    page_results: dict[str, dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[str]]:
    """
    Merge live data into existing model records without wiping known values.
    Returns (updated_models, list_of_change_descriptions).
    """
    merged = copy.deepcopy(existing_models)
    changes: list[str] = []

    or_lookup = _build_lookup(openrouter_records)
    aa_lookup = _build_lookup(aa_records)

    for model in merged:
        # 1. OpenRouter: pricing, context window, max output, and fallback releaseDate
        or_match = _match_record(model, or_lookup)
        if or_match:
            _apply_updates(
                model,
                or_match,
                "openrouter",
                (
                    "inputPrice",
                    "outputPrice",
                    "cachePrice",
                    "contextTokens",
                    "contextLabel",
                    "maxOutputLabel",
                    "releaseDate",
                ),
                changes,
                allow_overwrite_date=False,
            )

        # 2. Artificial Analysis (if API key configured): scores, latency, cost/task, pricing
        aa_match = _match_record(model, aa_lookup)
        if aa_match:
            _apply_updates(
                model,
                aa_match,
                "artificial_analysis",
                (
                    "aaIndex",
                    "costPerTask",
                    "ttftSec",
                    "inputPrice",
                    "outputPrice",
                    "releaseDate",
                ),
                changes,
                allow_overwrite_date=False,
            )

        # 3. Official release page metadata: only fills missing releaseDate
        release_url = model.get("releaseUrl")
        if release_url and release_url in page_results:
            page_info = page_results[release_url]
            if page_info.get("ok") and page_info.get("releaseDate") and not model.get("releaseDate"):
                model["releaseDate"] = page_info["releaseDate"]
                changes.append(
                    f"{model['name']}: releaseDate None -> {page_info['releaseDate']!r} (official_page)"
                )

    # Sort cleanly by AA Intelligence Index descending (nulls last)
    merged.sort(key=lambda m: (m.get("aaIndex") is None, -(m.get("aaIndex") or 0)))
    return merged, changes


def sync_version_history(
    existing_history: dict[str, list[dict[str, Any]]],
    models: list[dict[str, Any]],
) -> dict[str, list[dict[str, Any]]]:
    """Ensure every current model is tracked in its lab's version history."""
    history = copy.deepcopy(existing_history)

    for m in models:
        provider = m.get("provider")
        name = m.get("name")
        if not provider or not name or provider not in history:
            continue
        entries = history[provider]
        existing = next((e for e in entries if e.get("name") == name), None)
        if existing is None:
            entries.append(
                {
                    "name": name,
                    "date": m.get("releaseDate"),
                    "inputPrice": m.get("inputPrice"),
                    "outputPrice": m.get("outputPrice"),
                    "contextTokens": m.get("contextTokens"),
                    "contextLabel": m.get("contextLabel"),
                    "note": m.get("highlight") or "",
                }
            )
        else:
            # Keep prices/context up to date when upstream returns valid values
            for field in ("inputPrice", "outputPrice", "contextTokens", "contextLabel"):
                if m.get(field) is not None:
                    existing[field] = m[field]

    for provider, entries in history.items():
        entries.sort(key=lambda e: e.get("date") or "", reverse=True)

    return history
