import json

import httpx

from ..config import get_settings


class OpenRouterError(RuntimeError):
    pass


async def chat_json(
    *,
    model: str,
    system: str,
    user: str,
    temperature: float = 0.7,
    timeout: float = 90.0,
) -> dict:
    """Call an OpenRouter chat model and parse a JSON object from the response."""
    settings = get_settings()
    if not settings.openrouter_api_key:
        raise OpenRouterError("OPENROUTER_API_KEY is not set in the backend .env")

    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "temperature": temperature,
        "response_format": {"type": "json_object"},
    }
    headers = {
        "Authorization": f"Bearer {settings.openrouter_api_key}",
        "Content-Type": "application/json",
        # Optional but recommended by OpenRouter for attribution.
        "HTTP-Referer": "http://localhost:5173",
        "X-Title": "Local Business Growth Agent",
    }

    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(
            f"{settings.openrouter_base_url}/chat/completions",
            json=payload,
            headers=headers,
        )

    if resp.status_code != 200:
        raise OpenRouterError(
            f"OpenRouter {model} returned {resp.status_code}: {resp.text[:500]}"
        )

    data = resp.json()
    try:
        content = data["choices"][0]["message"]["content"]
    except (KeyError, IndexError) as e:
        raise OpenRouterError(f"Unexpected OpenRouter response: {data}") from e

    return _extract_json(content)


def _extract_json(content: str) -> dict:
    """Be forgiving: some models wrap JSON in prose or ```json fences."""
    content = content.strip()
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        pass

    # Strip code fences
    if content.startswith("```"):
        content = content.split("```", 2)
        content = content[1] if len(content) > 1 else content[0]
        content = content.removeprefix("json").strip()
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            pass

    # Last resort: grab the outermost {...}
    start, end = content.find("{"), content.rfind("}")
    if start != -1 and end != -1 and end > start:
        return json.loads(content[start : end + 1])

    raise OpenRouterError("Model did not return valid JSON")
