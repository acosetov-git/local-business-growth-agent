import asyncio

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError

from .config import get_settings
from .models import GenerateRequest, GenerateResponse, GrowthStrategy
from .prompts import SYSTEM_PROMPT, build_user_prompt
from .services import firecrawl, serper
from .services.openrouter import OpenRouterError, chat_json

settings = get_settings()

app = FastAPI(title="Local Business Growth Agent")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    return {"status": "ok"}


@app.get("/api/config")
async def config():
    """Tell the frontend which features are available, so it can show/hide toggles."""
    return {
        "primary_model": settings.primary_model,
        "compare_model": settings.compare_model,
        "openrouter_configured": bool(settings.openrouter_api_key),
        "firecrawl_enabled": settings.enable_firecrawl
        and bool(settings.firecrawl_api_key),
        "serper_enabled": settings.enable_serper and bool(settings.serper_api_key),
    }


async def _gather_context(req: GenerateRequest) -> dict:
    """Optionally enrich the brief with website + competitor data, in parallel."""
    context: dict = {}
    tasks = {}
    if req.use_firecrawl and req.website:
        tasks["website_summary"] = firecrawl.scrape_website(req.website)
    if req.use_serper:
        tasks["competitors"] = serper.find_competitors(
            req.business_type, req.city, limit=settings.serper_places_limit
        )

    if tasks:
        results = await asyncio.gather(*tasks.values(), return_exceptions=True)
        for key, value in zip(tasks.keys(), results):
            if not isinstance(value, Exception) and value:
                context[key] = value

    # Stage 2: scrape competitor websites (needs the competitor list first).
    # Combines "what customers say" (Maps reviews) with "how they present
    # themselves" (their own site). Capped to control cost and latency.
    if req.use_firecrawl and context.get("competitors"):
        targets = [c for c in context["competitors"] if c.get("website")][
            : settings.competitor_scrape_limit
        ]
        if targets:
            summaries = await asyncio.gather(
                *[
                    firecrawl.scrape_website(c["website"], max_chars=1500)
                    for c in targets
                ],
                return_exceptions=True,
            )
            for c, s in zip(targets, summaries):
                if not isinstance(s, Exception) and s:
                    c["website_summary"] = s
    return context


async def _generate_one(req: GenerateRequest, model: str, context: dict) -> GenerateResponse:
    user_prompt = build_user_prompt(req, context)
    try:
        raw = await chat_json(model=model, system=SYSTEM_PROMPT, user=user_prompt)
    except OpenRouterError as e:
        raise HTTPException(status_code=502, detail=str(e))

    try:
        strategy = GrowthStrategy.model_validate(raw)
    except ValidationError as e:
        raise HTTPException(
            status_code=502,
            detail=f"Model {model} returned data that didn't match the schema: {e.errors()[:3]}",
        )

    return GenerateResponse(model=model, strategy=strategy, context_used=context)


@app.post("/api/generate", response_model=GenerateResponse)
async def generate(req: GenerateRequest):
    """MVP core: one model → one growth strategy."""
    context = await _gather_context(req)
    model = req.model or settings.primary_model
    return await _generate_one(req, model, context)


@app.post("/api/compare")
async def compare(req: GenerateRequest):
    """Run the same brief through two models (Claude vs GPT by default) side by side."""
    context = await _gather_context(req)
    primary = req.model or settings.primary_model
    secondary = settings.compare_model

    results = await asyncio.gather(
        _generate_one(req, primary, context),
        _generate_one(req, secondary, context),
        return_exceptions=True,
    )

    out = []
    for model, res in zip((primary, secondary), results):
        if isinstance(res, HTTPException):
            out.append({"model": model, "error": res.detail})
        elif isinstance(res, Exception):
            out.append({"model": model, "error": str(res)})
        else:
            out.append(res.model_dump())

    return {"results": out, "context_used": context}
