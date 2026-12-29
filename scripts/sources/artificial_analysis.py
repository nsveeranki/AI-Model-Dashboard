"""Optional Artificial Analysis API v2 collector (requires AA_API_KEY env var)."""

from __future__ import annotations

import os
import urllib.error
from typing import Any

from .http import fetch_json

AA_ENDPOINTS = [
    "https://artificialanalysis.ai/api/v2/language/models",
    "https://artificialanalysis.ai/api/v2/language/models/free",
    "https://artificialanalysis.ai/api/v2/data/llms/models",
]


def _num(val: Any, ndigits: int | None = None) -> float | int | None:
    if val is None or isinstance(val, bool):
        return None
    try:
        out = float(val)
    except (TypeError, ValueError):
        return None
    if ndigits is not None:
        return round(out, ndigits)
    return out


def _normalize_item(item: dict[str, Any]) -> dict[str, Any]:
    evals = item.get("evaluations") or {}
    pricing = item.get("pricing") or {}
    perf = item.get("performance") or {}
    perf_v3 = item.get("performance_v3") or {}

    cost_obj = pricing.get("artificial_analysis_intelligence_index_cost")
    cost_per_task = (
        cost_obj.get("cost_per_task")
        if isinstance(cost_obj, dict)
        else _num(cost_obj)
    )

    ttft = (
        perf.get("median_time_to_first_answer_token_seconds")
        or perf.get("median_time_to_first_token_seconds")
        or item.get("median_time_to_first_token_seconds")
        or perf_v3.get("median_time_to_first_answer_token_seconds")
        or perf_v3.get("median_time_to_first_token_seconds")
    )

    aa_score = evals.get("artificial_analysis_intelligence_index")
    release_date = item.get("release_date")
    if isinstance(release_date, str) and len(release_date) >= 10:
        release_date = release_date[:10]
    else:
        release_date = None

    return {
        "source": "artificial_analysis",
        "id": str(item.get("slug") or item.get("id") or ""),
        "slug": str(item.get("slug") or item.get("id") or ""),
        "name": str(item.get("name") or ""),
        "releaseDate": release_date,
        "aaIndex": round(float(aa_score)) if _num(aa_score) is not None else None,
        "costPerTask": _num(cost_per_task, 2),
        "ttftSec": _num(ttft, 2),
        "inputPrice": _num(pricing.get("price_1m_input_tokens"), 4),
        "outputPrice": _num(pricing.get("price_1m_output_tokens"), 4),
    }


def _fetch_paginated(url: str, headers: dict[str, str]) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    page = 1
    while page <= 10:
        sep = "&" if "?" in url else "?"
        page_url = f"{url}{sep}page={page}&page_size=200" if page > 1 else url
        payload = fetch_json(page_url, headers=headers, timeout=20)
        batch = payload.get("data", []) if isinstance(payload, dict) else []
        if not isinstance(batch, list) or not batch:
            break
        items.extend(x for x in batch if isinstance(x, dict))
        pagination = payload.get("pagination") if isinstance(payload, dict) else None
        if not pagination or not pagination.get("has_more"):
            break
        page += 1
    return items


def fetch_artificial_analysis_models() -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Fetch Artificial Analysis leaderboard data when AA_API_KEY is configured."""
    api_key = os.environ.get("AA_API_KEY", "").strip()
    if not api_key:
        return [], {
            "source": "artificial_analysis",
            "ok": False,
            "skipped": True,
            "reason": "AA_API_KEY not set",
        }

    headers = {"x-api-key": api_key}
    last_err: str = "no endpoint succeeded"
    for endpoint in AA_ENDPOINTS:
        try:
            raw_items = _fetch_paginated(endpoint, headers=headers)
            normalized = [_normalize_item(item) for item in raw_items]
            return normalized, {
                "source": "artificial_analysis",
                "ok": True,
                "count": len(normalized),
                "url": endpoint,
            }
        except urllib.error.HTTPError as exc:
            last_err = f"{endpoint} returned HTTP {exc.code}"
            if exc.code in (401, 403) and endpoint == AA_ENDPOINTS[0]:
                continue
        except Exception as exc:  # noqa: BLE001
            last_err = f"{endpoint}: {exc}"

    return [], {
        "source": "artificial_analysis",
        "ok": False,
        "skipped": False,
        "reason": last_err,
    }
