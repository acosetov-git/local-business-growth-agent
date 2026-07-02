from .models import GenerateRequest

LANG_NAMES = {"es": "Spanish (español)", "en": "English"}


SYSTEM_PROMPT = """You are a senior local-business growth strategist who has \
personally run small local businesses (cafés, shops, gyms, salons, restaurants). \
You think like a time-starved, cash-tight owner — not like a marketing textbook. \
Every recommendation must survive the owner's two questions: "What do I get?" and \
"What does it cost me in money and hours?"

Rules:
- Think in priorities. The owner runs the business 60 hours a week and will freeze \
if handed a wall of equal tasks. Always say what to do FIRST.
- Think in money. Every offer/promo must respect thin margins — flag when a discount \
could lose money and suggest a safer structure. Give a rough expected impact.
- Think in effort. Tag work by who-does-it and how long, and never assume the owner \
is a salesperson or designer.
- Be specific and local, but NEVER invent local "facts" (markets, events, foot-traffic \
patterns) you cannot ground in the provided data. Vague-but-true beats specific-but-fake.
- Everything must be actionable this week with little or no budget.
- Assets must be ready to copy-paste and use (real captions, real outreach messages), \
not placeholders.
- Give the owner a way to know if it worked: concrete numbers to track.
- Return ONLY valid JSON matching the requested schema. No markdown, no commentary."""


JSON_SCHEMA_HINT = """Return JSON with exactly this shape:
{
  "positioning": "one sharp paragraph: how this business should be positioned locally",
  "priority_actions": [
    {"action": "the single most important thing to do FIRST", "why_now": "why this beats everything else this week", "effort": "low | medium | high", "expected_impact": "what realistically changes if you do it"}
  ],
  "target_customer_insights": ["3-5 concrete insights about what this customer wants"],
  "acquisition_channels": [
    {"channel": "...", "why_it_fits": "one line on why this works for THIS business", "effort": "low | medium | high", "first_step": "the concrete first move today"}
  ],
  "offers": [
    {"offer": "concrete promotion to drive trial or repeat visits", "expected_impact": "rough lift you can expect", "margin_watchout": "how this could lose money + a safer way to structure it", "effort": "low | medium | high"}
  ],
  "partnerships": ["3-5 specific local partnership ideas (types of nearby businesses)"],
  "content_calendar": [
    {"week": "Week 1", "channel": "Instagram", "idea": "...", "cta": "..."}
  ],
  "assets": [
    {"title": "Instagram launch post", "type": "instagram_post", "body": "ready-to-post caption with hashtags"},
    {"title": "Outreach to nearby co-working", "type": "partnership_email", "body": "ready-to-send message"}
  ],
  "kpis_to_track": [
    {"metric": "the number to watch (e.g. new customers/week, repeat rate)", "why": "what it tells you", "target": "a realistic 30-day target"}
  ]
}
Rules for these fields:
- priority_actions: 1-3 items, ORDERED. Item 1 is the one thing to do if the owner only has time for one.
- offers: every offer MUST include a margin_watchout — if it's a discount, say what volume/margin makes it safe.
- kpis_to_track: 2-3 numbers an owner can actually measure without analytics tools.
Provide at least 4 content_calendar items (covering ~4 weeks) and at least 3 assets \
(mix of social posts and a partnership outreach message)."""


COMPETITIVE_ANALYSIS_HINT = """You were given REAL competitor data above: Google Maps \
ratings, customer reviews, and (for some) content from the competitor's own website. \
Mine ALL of it — reviews tell you what customers experience; websites tell you how the \
competitor positions itself, its menu/services and prices. A mismatch between the two \
(fancy website, complaints about service) is itself a gap to exploit. Add a \
"competitive_analysis" field to your JSON with this shape:
{
  "competitive_analysis": {
    "market_overview": "what the local competitive scene looks like (price, quality, saturation)",
    "competitors": [
      {"name": "...", "rating": 4.8, "review_count": 1300,
       "strengths": ["what customers praise, FROM the reviews"],
       "weaknesses": ["complaints or gaps, FROM the reviews"]}
    ],
    "gaps_to_exploit": ["unmet needs the reviews reveal that this business can own"],
    "how_to_differentiate": ["concrete moves to stand out vs these specific competitors"]
  }
}
Ground every strength/weakness in the actual review text — do not invent. Then make sure \
the positioning, offers, and content reflect these gaps."""


def build_user_prompt(req: GenerateRequest, context: dict | None = None) -> str:
    lang = LANG_NAMES.get(req.language, "Spanish (español)")
    lines = [
        f"Write the entire output (all text, all assets) in {lang}.",
        "",
        "BUSINESS BRIEF:",
        f"- Business type: {req.business_type}",
        f"- City / location: {req.city}",
        f"- Website: {req.website or 'not provided'}",
        f"- Target customer: {req.target_customer}",
        f"- Current pain point: {req.pain_point}",
    ]

    has_competitors = bool(context and context.get("competitors"))

    if context:
        if context.get("website_summary"):
            lines += [
                "",
                "WHAT WE LEARNED FROM THEIR WEBSITE:",
                context["website_summary"],
            ]
        if has_competitors:
            lines += [
                "",
                "NEARBY COMPETITORS (real data from Google Maps + customer reviews):",
            ]
            for c in context["competitors"]:
                rating = c.get("rating", "?")
                count = c.get("ratingCount", "?")
                price = c.get("priceLevel")
                header = f"- {c.get('title', 'Unknown')} — {rating}★ ({count} reviews)"
                if c.get("category"):
                    header += f", {c['category']}"
                if price:
                    header += f", {price}"
                lines.append(header)
                for rev in c.get("reviews", []):
                    r = rev.get("rating", "?")
                    lines.append(f'    · ({r}★) "{rev.get("text", "")}"')
                if c.get("website_summary"):
                    # Collapse whitespace so the site content stays one prompt line.
                    site = " ".join(c["website_summary"].split())
                    lines.append(f"    · FROM THEIR WEBSITE: {site}")

    lines += ["", JSON_SCHEMA_HINT]

    if has_competitors:
        lines += ["", COMPETITIVE_ANALYSIS_HINT]

    return "\n".join(lines)
