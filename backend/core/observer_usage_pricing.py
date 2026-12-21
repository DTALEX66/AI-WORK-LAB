# SPDX-License-Identifier: MIT
"""Estimate canonical usage with explicitly supplied, time-bound prices."""
from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone
from decimal import Decimal
import json
import math
from pathlib import Path


def _token_coverage(rows: list[dict]) -> dict:
    coverage = {}
    for key in ("input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens"):
        values = [row.get(key) for row in rows if row.get("quality") == "EXACT_SOURCE"]
        measured = [value for value in values if type(value) is int and value >= 0]
        coverage[key] = {"total": sum(measured) if measured else None,
                         "measured_samples": len(measured)}
    return coverage


def _read_time(value) -> datetime:
    if not isinstance(value, str):
        raise ValueError("pricing and usage timestamps must be text")
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        raise ValueError("pricing and usage timestamps require a timezone")
    return parsed


def _quote_status(quote, now: datetime) -> tuple[str, tuple | None]:
    if quote is None:
        return "UNKNOWN", None
    try:
        observed = _read_time(quote.get("observed_at"))
        until = _read_time(quote.get("valid_until"))
        source = quote.get("source")
        if not isinstance(source, str) or not source.strip() or until <= observed or now < observed:
            return "INVALID", None
        if now > until:
            return "STALE", None
        if quote.get("billing") == "subscription":
            return "NOT_METERED", None
        rates = (quote.get("input_per_million"), quote.get("output_per_million"))
        currency = quote.get("currency")
        if (quote.get("billing") != "metered" or not isinstance(currency, str)
                or len(currency) != 3 or not currency.isascii() or not currency.isupper()
                or not currency.isalpha() or any(type(rate) not in (float, int) or rate < 0
                                                or not math.isfinite(rate) for rate in rates)):
            return "INVALID", None
        return "ESTIMATED", (source, observed, until, currency, *(Decimal(str(rate)) for rate in rates))
    except (TypeError, ValueError, OverflowError):
        return "INVALID", None


def project_usage_pricing(samples: list[dict], catalog_path: Path, *, now: datetime | None = None) -> dict:
    """Keep estimates separate from the canonical usage and reconciled-cost summary."""
    now = now or datetime.now(timezone.utc)
    if catalog_path.resolve().parent != catalog_path.parent.resolve():
        raise ValueError("pricing catalog must stay in the workspace state directory")
    try:
        catalog = json.loads(catalog_path.read_text(encoding="utf-8-sig"))
    except FileNotFoundError:
        catalog = []
    if not isinstance(catalog, list):
        raise ValueError("pricing catalog must be a list")
    quotes = {}
    for quote in catalog:
        if not isinstance(quote, dict) or not all(
                isinstance(quote.get(key), str) and quote[key].strip() for key in ("provider", "model")):
            raise ValueError("pricing catalog requires a provider and model for each quote")
        key = (quote["provider"], quote["model"])
        if key in quotes:
            raise ValueError("pricing catalog repeats a provider/model quote")
        quotes[key] = quote

    grouped = defaultdict(list)
    for row in samples:
        grouped[(row["project_id"], row["provider"], row["model"])].append(row)

    result = []
    for (project, provider, model), rows in sorted(grouped.items()):
        status, price = _quote_status(quotes.get((provider, model)), now)
        latencies = [row["latency_ms"] for row in rows
                     if row["quality"] == "EXACT_SOURCE" and row.get("latency_ms") is not None]
        result_row = {"project_id": project, "provider": provider, "model": model,
                      "price_status": status, "sample_count": len(rows),
                      "priced_sample_count": 0, "estimated_cost": None,
                      "measured_tokens": _token_coverage(rows),
                      "latency_ms": {"total": str(sum(Decimal(str(value)) for value in latencies)) if latencies else None,
                                     "measured_samples": len(latencies)}}
        if price:
            source, observed, until, currency, input_rate, output_rate = price
            total = Decimal(0)
            unsupported_cache_tariff = False
            for row in rows:
                tokens = (row["input_tokens"], row["output_tokens"])
                if row["quality"] != "EXACT_SOURCE" or any(type(count) is not int or count < 0 for count in tokens):
                    continue
                try:
                    at = _read_time(row["observed_at"])
                except ValueError:
                    continue
                if observed <= at <= min(now, until):
                    # Quotes describe only plain input/output unit rates. Without a
                    # tariff defining cached-read/write pricing and whether those
                    # tokens overlap input, a full estimate would silently guess.
                    if any(type(row.get(key)) is int and row[key] > 0
                           for key in ("cache_read_tokens", "cache_write_tokens")):
                        unsupported_cache_tariff = True
                        continue
                    total += (tokens[0] * input_rate + tokens[1] * output_rate) / 1_000_000
                    result_row["priced_sample_count"] += 1
            result_row.update(currency=currency, price_source=source, price_valid_until=until.isoformat())
            if result_row["priced_sample_count"] == len(rows):
                result_row["estimated_cost"] = str(total)
            else:
                result_row["price_status"] = ("CACHE_TARIFF_UNSUPPORTED" if unsupported_cache_tariff
                                              else "USAGE_COVERAGE_INCOMPLETE")
        result.append(result_row)
    return {"scope": "canonical_usage_samples", "models": result}
