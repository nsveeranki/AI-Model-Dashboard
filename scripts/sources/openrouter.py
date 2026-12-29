"""OpenRouter public catalog collector (no API key required)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from .http import fetch_json

OPENROUTER_MODELS_URL = "https://openrouter.ai/api/v1/models"


def _to_price_per_million(raw: Any) -> float | None:
    if raw is None or raw == "":
        return None
    try:
        val = float(raw)
    except (TypeError, ValueError):
        return None
    if val < 0:
        return None
    # OpenRouter pricing is USD per token -> convert to USD per 1M tokens
    return round(val * 1_000_000, 4)


def _format_token_label(tokens: int | None) -> str | None:
    if not tokens or tokens <= 0:
        return None
    if tokens >= 1_000_000:
        millions = tokens / 1_000_000
        # Match dashboard labels like "1M", "1.05M", "4M"
        if abs(millions - round(millions)) < 0.06:
            return f"{round(millions)}M"
        return f"{millions:.2f}".rstrip("0").rstrip(".") + "M"
    if tokens >= 1_000:
        return f"{round(tokens / 1_000)}K"
    return str(tokens)


def _unix_to_iso_date(raw: Any) -> str | None:
    if not raw:
        return None
    try:
        ts = int(raw)
        if ts <= 0:
            return None
        return datetime.fromtimestamp(ts, tz=timezone.utc).strftime("%Y-%m-%d")
    except (TypeError, ValueError, OSError):
        return None


def fetch_openrouter_models() -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Fetch normalized model records from OpenRouter's public /api/v1/models."""
    payload = fetch_json(OPENROUTER_MODELS_URL, timeout=20)
    raw_items = payload.get("data", []) if isinstance(payload, dict) else []

    normalized: list[dict[str, Any]] = []
    for item in raw_items:
        if not isinstance(item, dict):
            continue
        model_id = str(item.get("id") or "").strip()
        if not model_id:
            continue

        pricing = item.get("pricing") or {}
        top_provider = item.get("top_provider") or {}
        ctx = item.get("context_length") or top_provider.get("context_length")
        max_out = top_provider.get("max_completion_tokens")

        try:
            ctx_int = int(ctx) if ctx else None
        except (TypeError, ValueError):
            ctx_int = None

        try:
            max_out_int = int(max_out) if max_out else None
        except (TypeError, ValueError):
            max_out_int = None

        normalized.append(
            {
                "source": "openrouter",
                "id": model_id,
                "slug": str(item.get("canonical_slug") or model_id),
                "name": str(item.get("name") or model_id),
                "releaseDate": _unix_to_iso_date(item.get("created")),
                "inputPrice": _to_price_per_million(pricing.get("prompt")),
                "outputPrice": _to_price_per_million(pricing.get("completion")),
                "cachePrice": _to_price_per_million(pricing.get("input_cache_read")),
                "contextTokens": ctx_int,
                "contextLabel": _format_token_label(ctx_int),
                "maxOutputLabel": _format_token_label(max_out_int),
            }
        )

    status = {
        "source": "openrouter",
        "ok": True,
        "count": len(normalized),
        "url": OPENROUTER_MODELS_URL,
    }
    return normalized, status
