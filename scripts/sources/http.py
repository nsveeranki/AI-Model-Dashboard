"""Shared HTTP utilities built on the Python standard library."""

from __future__ import annotations

import gzip
import json
import time
import urllib.error
import urllib.request
from typing import Any

DEFAULT_USER_AGENT = (
    "AIModelTrackerBot/1.0 (+https://github.com/; scheduled metadata collector)"
)
DEFAULT_TIMEOUT = 15
DEFAULT_RETRIES = 2


def _decode_body(raw: bytes, content_encoding: str | None) -> str:
    if content_encoding and "gzip" in content_encoding.lower():
        raw = gzip.decompress(raw)
    return raw.decode("utf-8", errors="replace")


def fetch_text(
    url: str,
    headers: dict[str, str] | None = None,
    timeout: int = DEFAULT_TIMEOUT,
    retries: int = DEFAULT_RETRIES,
    max_bytes: int = 2_500_000,
) -> tuple[int, str]:
    """Fetch a URL and return (status_code, decoded_text) with simple retries."""
    req_headers = {
        "User-Agent": DEFAULT_USER_AGENT,
        "Accept": "text/html,application/json;q=0.9,*/*;q=0.8",
        "Accept-Encoding": "gzip",
    }
    if headers:
        req_headers.update(headers)

    last_err: Exception | None = None
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=req_headers, method="GET")
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                status = resp.getcode() or 200
                raw = resp.read(max_bytes)
                encoding = resp.headers.get("Content-Encoding")
                return status, _decode_body(raw, encoding)
        except urllib.error.HTTPError as exc:
            # Do not retry client auth/not-found/forbidden responses
            if exc.code in (400, 401, 403, 404, 451):
                raise
            last_err = exc
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_err = exc

        if attempt < retries:
            time.sleep(1.5 * (attempt + 1))

    assert last_err is not None
    raise last_err


def fetch_json(
    url: str,
    headers: dict[str, str] | None = None,
    timeout: int = DEFAULT_TIMEOUT,
    retries: int = DEFAULT_RETRIES,
) -> Any:
    """Fetch a JSON endpoint (with a generous byte cap for large catalogs)."""
    merged_headers = {"Accept": "application/json"}
    if headers:
        merged_headers.update(headers)
    _, body = fetch_text(
        url,
        headers=merged_headers,
        timeout=timeout,
        retries=retries,
        max_bytes=12_000_000,
    )
    return json.loads(body)
