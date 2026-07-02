import httpx

from ..config import get_settings


async def scrape_website(
    url: str, timeout: float = 60.0, max_chars: int = 4000
) -> str | None:
    """Scrape a website to markdown via Firecrawl. Returns a trimmed summary text,
    or None if disabled/unavailable. Failures are swallowed (it's optional)."""
    settings = get_settings()
    if not settings.enable_firecrawl or not settings.firecrawl_api_key or not url:
        return None

    headers = {
        "Authorization": f"Bearer {settings.firecrawl_api_key}",
        "Content-Type": "application/json",
    }
    payload = {"url": url, "formats": ["markdown"], "onlyMainContent": True}

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(
                "https://api.firecrawl.dev/v1/scrape", json=payload, headers=headers
            )
        if resp.status_code != 200:
            return None
        data = resp.json()
        markdown = (data.get("data") or {}).get("markdown") or ""
        markdown = markdown.strip()
        if not markdown:
            return None
        # Keep it small so we don't blow the prompt budget.
        return markdown[:max_chars]
    except Exception:
        return None
