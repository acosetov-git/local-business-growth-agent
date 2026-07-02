from typing import Literal

from pydantic import BaseModel, Field

Language = Literal["es", "en"]


class GenerateRequest(BaseModel):
    business_type: str = Field(..., examples=["Specialty coffee café"])
    city: str = Field(..., examples=["Alicante"])
    website: str | None = Field(default=None, examples=["https://abracadabra.example"])
    target_customer: str = Field(
        ..., examples=["Remote workers and students who want a quiet place to work"]
    )
    pain_point: str = Field(
        ..., examples=["Slow mornings, regulars but few new customers"]
    )
    language: Language = "es"

    # Feature toggles for this run (only used if the server has keys + flags on)
    use_firecrawl: bool = False
    use_serper: bool = False

    # Optional model overrides (fall back to server defaults)
    model: str | None = None


# ── Strategy schema returned by the LLM ─────────────────────────────


# Descriptive sub-fields default to "" so one field a model forgets to return
# doesn't fail the whole generation; the frontend already renders them optionally.
class PriorityAction(BaseModel):
    action: str  # the single most important thing to do, in order
    why_now: str = ""  # why it beats everything else this week
    effort: str = ""  # low | medium | high
    expected_impact: str = ""  # what realistically changes if you do it


class AcquisitionChannel(BaseModel):
    channel: str
    why_it_fits: str = ""  # why this works for THIS business
    effort: str = ""  # low | medium | high
    first_step: str = ""  # the concrete first move today


class Offer(BaseModel):
    offer: str  # the promotion
    expected_impact: str = ""  # rough lift to expect
    margin_watchout: str = ""  # how it could lose money + safer structure
    effort: str = ""  # low | medium | high


class Kpi(BaseModel):
    metric: str  # the number to watch
    why: str = ""  # what it tells you
    target: str = ""  # realistic 30-day target


class ContentCalendarItem(BaseModel):
    week: str
    channel: str
    idea: str
    cta: str


class Asset(BaseModel):
    title: str
    type: str  # e.g. "instagram_post", "partnership_email"
    body: str


class CompetitorInsight(BaseModel):
    name: str
    rating: float | None = None
    review_count: int | None = None
    strengths: list[str] = []  # what customers love (mined from reviews)
    weaknesses: list[str] = []  # complaints / gaps (mined from reviews)


class CompetitiveAnalysis(BaseModel):
    market_overview: str = ""
    competitors: list[CompetitorInsight] = []
    gaps_to_exploit: list[str] = []  # openings the reviews reveal
    how_to_differentiate: list[str] = []  # concrete moves vs these competitors


class GrowthStrategy(BaseModel):
    positioning: str
    priority_actions: list[PriorityAction] = []
    target_customer_insights: list[str]
    competitive_analysis: CompetitiveAnalysis | None = None
    acquisition_channels: list[AcquisitionChannel]
    offers: list[Offer]
    partnerships: list[str]
    content_calendar: list[ContentCalendarItem]
    assets: list[Asset]
    kpis_to_track: list[Kpi] = []


class GenerateResponse(BaseModel):
    model: str
    strategy: GrowthStrategy
    context_used: dict = {}  # scraped/competitor data fed to the model (transparency)
