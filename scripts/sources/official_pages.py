"""Official company release/docs page checker and metadata extractor."""

from __future__ import annotations

import json
import re
import urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed
from html.parser import HTMLParser
from typing import Any

from .http import fetch_text

ISO_DATE_RE = re.compile(r"\b(20\d{2}-\d{2}-\d{2})\b")


class _MetadataParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.title = ""
        self._in_title = False
        self.meta: dict[str, str] = {}
        self.json_ld_blocks: list[str] = []
        self._in_json_ld = False
        self._current_ld: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        attr_map = {k.lower(): (v or "").strip() for k, v in attrs}
        if t == "title":
            self._in_title = True
        elif t == "meta":
            key = (attr_map.get("property") or attr_map.get("name") or "").lower()
            content = attr_map.get("content", "")
            if key and content and key not in self.meta:
                self.meta[key] = content
        elif t == "script" and attr_map.get("type", "").lower() == "application/ld+json":
            self._in_json_ld = True
            self._current_ld = []

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t == "title":
            self._in_title = False
        elif t == "script" and self._in_json_ld:
            self._in_json_ld = False
            block = "".join(self._current_ld).strip()
            if block:
                self.json_ld_blocks.append(block)

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title += data
        elif self._in_json_ld:
            self._current_ld.append(data)


def _extract_date_from_json_ld(blocks: list[str]) -> str | None:
    for block in blocks:
        try:
            parsed = json.loads(block)
        except json.JSONDecodeError:
            continue
        candidates = parsed if isinstance(parsed, list) else [parsed]
        for node in candidates:
            if not isinstance(node, dict):
                continue
            for field in ("datePublished", "dateCreated", "dateModified"):
                raw = node.get(field)
                if isinstance(raw, str):
                    m = ISO_DATE_RE.search(raw)
                    if m:
                        return m.group(1)
    return None


def _inspect_single_url(url: str) -> dict[str, Any]:
    try:
        status, html = fetch_text(url, timeout=12, retries=1, max_bytes=450_000)
        parser = _MetadataParser()
        parser.feed(html)

        pub_raw = (
            parser.meta.get("article:published_time")
            or parser.meta.get("og:published_time")
            or parser.meta.get("publishdate")
            or parser.meta.get("date")
        )
        date_found = None
        if pub_raw:
            m = ISO_DATE_RE.search(pub_raw)
            date_found = m.group(1) if m else None
        if not date_found:
            date_found = _extract_date_from_json_ld(parser.json_ld_blocks)

        title = " ".join(parser.title.split())[:160]
        description = " ".join(
            (parser.meta.get("description") or parser.meta.get("og:description") or "").split()
        )[:240]

        return {
            "url": url,
            "ok": 200 <= status < 400,
            "status": status,
            "releaseDate": date_found,
            "title": title or None,
            "description": description or None,
        }
    except urllib.error.HTTPError as exc:
        return {
            "url": url,
            "ok": False,
            "status": exc.code,
            "error": f"HTTP {exc.code}",
            "releaseDate": None,
        }
    except Exception as exc:  # noqa: BLE001
        return {
            "url": url,
            "ok": False,
            "status": None,
            "error": str(exc)[:140],
            "releaseDate": None,
        }


def check_official_pages(
    models: list[dict[str, Any]], max_workers: int = 6
) -> tuple[dict[str, dict[str, Any]], dict[str, Any]]:
    """Fetch unique official release/docs URLs concurrently and extract metadata."""
    unique_urls: list[str] = []
    seen: set[str] = set()
    for m in models:
        for key in ("releaseUrl", "docsUrl"):
            url = m.get(key)
            if isinstance(url, str) and url.startswith("http") and url not in seen:
                seen.add(url)
                unique_urls.append(url)

    results: dict[str, dict[str, Any]] = {}
    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        future_map = {pool.submit(_inspect_single_url, url): url for url in unique_urls}
        for future in as_completed(future_map):
            url = future_map[future]
            results[url] = future.result()

    ok_count = sum(1 for r in results.values() if r.get("ok"))
    blocked_or_failed = [
        {"url": u, "error": r.get("error") or f"HTTP {r.get('status')}"}
        for u, r in sorted(results.items())
        if not r.get("ok")
    ]

    summary = {
        "source": "official_pages",
        "ok": ok_count > 0,
        "checked": len(unique_urls),
        "reachable": ok_count,
        "unreachable": len(blocked_or_failed),
        "failures": blocked_or_failed,
    }
    return results, summary
