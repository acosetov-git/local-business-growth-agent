import asyncio

import httpx

from ..config import get_settings

# /maps (not /places): same Google Maps data but richer — includes website,
# phone and opening hours — and returns 20 results per request instead of 10.
PLACES_URL = "https://google.serper.dev/maps"
REVIEWS_URL = "https://google.serper.dev/reviews"
PAGE_SIZE = 20


async def research_competitors(
    business_type: str,
    city: str,
    limit: int = 6,
    reviews_per_place: int = 10,
    deep_reviews_for: int = 10,
    timeout: float = 30.0,
) -> list[dict]:
    """Find nearby competitors via Serper Places (Google Maps), then pull a few
    recent reviews for the top places so we can mine real customer sentiment.

    Returns a list of competitor dicts; [] if disabled or unavailable. All failures
    are swallowed (this is an optional enrichment, not a hard dependency)."""
    settings = get_settings()
    if not settings.enable_serper or not settings.serper_api_key:
        return []

    headers = {
        "X-API-KEY": settings.serper_api_key,
        "Content-Type": "application/json",
    }

    competitors = await _places(business_type, city, limit, headers, timeout)
    if not competitors:
        return []

    # Fetch reviews for the top N places in parallel (the "inside" signal).
    targets = [c for c in competitors if c.get("cid")][:deep_reviews_for]
    if targets:
        review_lists = await asyncio.gather(
            *[_reviews(c["cid"], reviews_per_place, headers, timeout) for c in targets],
            return_exceptions=True,
        )
        for c, revs in zip(targets, review_lists):
            if not isinstance(revs, Exception) and revs:
                c["reviews"] = revs

    return competitors


async def _places(business_type, city, limit, headers, timeout) -> list[dict]:
    """Serper /maps returns ~20 results per request; paginate until we have
    `limit` places (or Google runs out)."""
    out: list[dict] = []
    seen_cids: set = set()
    max_pages = (limit + PAGE_SIZE - 1) // PAGE_SIZE
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            for page in range(1, max_pages + 1):
                payload = {"q": f"{business_type} in {city}", "page": page}
                resp = await client.post(PLACES_URL, json=payload, headers=headers)
                if resp.status_code != 200:
                    break
                places = resp.json().get("places", [])
                if not places:
                    break
                for p in places:
                    cid = p.get("cid")
                    if cid and cid in seen_cids:
                        continue
                    seen_cids.add(cid)
                    out.append(
                        {
                            "title": p.get("title"),
                            "rating": p.get("rating"),
                            "ratingCount": p.get("ratingCount"),
                            "address": p.get("address"),
                            "category": p.get("category"),
                            "priceLevel": p.get("priceLevel"),
                            "website": p.get("website"),
                            "cid": cid,
                        }
                    )
                    if len(out) >= limit:
                        return out
    except Exception:
        pass
    return out[:limit]


async def _reviews(cid, count, headers, timeout) -> list[dict]:
    """Best-effort fetch of Google reviews for one place via Serper /reviews."""
    payload = {"cid": cid}
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(REVIEWS_URL, json=payload, headers=headers)
        if resp.status_code != 200:
            return []
        reviews = resp.json().get("reviews", [])
    except Exception:
        return []

    out = []
    for r in reviews[:count]:
        text = (r.get("snippet") or r.get("text") or "").strip()
        if not text:
            continue
        out.append({"rating": r.get("rating"), "text": text[:400]})
    return out


# Backwards-compatible alias (older callers used find_competitors).
find_competitors = research_competitors
