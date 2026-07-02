# Local Business Growth Agent

**Tell it about a local business — it researches the real local market and hands back
a prioritized growth plan with ready-to-use marketing assets.**

Built for a live demo using a real local business (the café **Abracadabra**, Alicante).

---

## Part 1 — What it does (no tech knowledge needed)

Imagine hiring a marketing consultant for a small café. A good one would:

1. Listen to what the owner says about their business and their biggest problem
2. Look at the café's website
3. Walk around the neighborhood, check out every competitor
4. Read what customers write about those competitors online
5. Spot what nobody in the area is doing well
6. Come back with a plan: *"do this first, here's why, here's what it costs you
   in hours and money"* — plus the actual Instagram posts and outreach messages,
   written and ready to send

This app does exactly that, in about a minute, using AI.

### What information does it use?

| Source | What it learns | Example |
|---|---|---|
| **Your brief** (the form) | Business type, city, target customer, the #1 pain point | *"Specialty café in Alicante, remote workers, mornings are slow"* |
| **Your website** *(optional)* | How you currently present yourself | Menu, prices, tone, what you emphasize |
| **Google Maps** *(optional)* | Up to 20 real nearby competitors: ratings, review counts, price levels | *"Point Bianco — 4.9★, 649 reviews, €1–10"* |
| **Competitors' Google reviews** | What real customers love and complain about (10 recent reviews for the top 10 competitors) | *"(2★) the wifi is terrible and there are no power outlets"* |
| **Competitors' websites** | How rivals position themselves, their menus and prices | *"Brunch till 13:00, book online"* |

Nothing is invented: the competitor names, ratings and review quotes are real,
pulled live from Google Maps at the moment you click the button.

### How does it decide what to recommend?

All of that information is handed to an AI model with strict instructions to think
like **a time-starved, cash-tight business owner**, not a marketing textbook:

- **Priorities first.** The owner works 60 hours a week. The plan always says what
  to do FIRST, not a wall of 20 equal tasks.
- **Money-aware.** Every promotion must respect thin margins — the AI must flag how
  a discount could lose money and suggest a safer structure.
- **Effort-tagged.** Every action is labeled low / medium / high effort, so the
  owner can see what fits into a busy week.
- **Grounded in evidence.** Competitor strengths and weaknesses must come from the
  actual review text. A pattern like *"three competitors get complaints about slow
  wifi"* becomes a **gap to exploit** — something this business can own.
- **Ready to use.** The output includes real, finished assets: Instagram captions,
  partnership outreach messages — copy, paste, send.
- **Measurable.** The plan ends with 2–3 numbers the owner can track without any
  analytics tools, to know within 30 days if it's working.

### What comes out?

An interactive report with these sections:

1. **Your growth plan** — positioning in one sharp paragraph + a "Do this first"
   checklist you can tick off
2. **Customer insights** — what your target customer actually wants
3. **Competitive intel** — every rival with what customers love / complain about,
   the **gaps to exploit**, and how to stand out
4. **Acquisition channels** — where to find new customers, with the first concrete step
5. **Offers** — promotions with expected impact *and* margin warnings
6. **Local partnerships** — which nearby businesses to team up with
7. **Content calendar** — ~4 weeks of post ideas with calls-to-action
8. **Ready-to-use assets** — finished posts and messages with a Copy button
9. **KPIs** — the numbers to watch

There's also a **"Compare two models"** mode: the same brief is sent to two
different AI models side by side, and you can flip between their answers
section by section — useful for seeing how different AIs reason.

### Step by step, what happens when you click "Generate growth plan"

```
 You fill the brief and click Generate
        │
        ▼
 1. Reading your brief          — the form is sent to the server
 2. Reading your website        — Firecrawl fetches your site and turns it into text
 3. Finding nearby competitors  — one Google Maps search via Serper (up to 20 places)
 4. Mining their Google reviews — 10 recent reviews for each of the top 10 rivals
 5. Reading competitor websites — the top 10 rival sites are also fetched and read
 6. Spotting gaps to exploit    — everything is combined into one big "research file"
 7. Drafting your plan          — the AI reads it all and writes the strategy
 8. Writing ready-to-use assets — output is checked against a strict format
        │
        ▼
 The interactive report appears
```

Steps 2–5 are optional power-ups (toggles in the form). If they're off, the AI
works from the brief alone. If any of them fails (a site is down, no reviews
exist), the app quietly continues with whatever it got — an enrichment failing
never breaks the plan.

---

## Part 2 — Tech

### Stack

- **Frontend:** React 18 + Vite (no UI framework, single CSS design system with
  midnight/daylight themes)
- **Backend:** FastAPI (Python 3.11), async throughout
- **AI:** OpenRouter — any model id works; defaults are set in `.env`
  (primary + comparison model)
- **Website scraping:** [Firecrawl](https://firecrawl.dev) — URL → clean markdown
- **Competitor research:** [Serper.dev](https://serper.dev) — Google Maps
  (`/maps` for places incl. websites, `/reviews` for review text)

### How the pieces talk

```
React form ──POST /api/generate──▶ FastAPI
                                     │
                                     ├─ in parallel:
                                     │    Firecrawl  (your website → markdown)
                                     │    Serper /maps (competitors, paginated)
                                     │         └─ Serper /reviews × top 10 (parallel)
                                     ├─ then: Firecrawl × top 10 competitor
                                     │        websites (parallel, 1500 chars each)
                                     │
                                     ├─ build_user_prompt() assembles brief +
                                     │  research into one prompt (app/prompts.py)
                                     ├─ OpenRouter chat completion (JSON mode)
                                     └─ Pydantic validates the reply against
                                        GrowthStrategy (app/models.py) — retry-free,
                                        502 with details if the model breaks schema
                                     ▼
React renders the report (Report.jsx + sections.jsx registry)
```

Key design decisions:

- **All enrichments are optional and fail-soft** — every Serper/Firecrawl call
  swallows exceptions and returns empty; the plan generation never depends on them.
- **The output is a strict schema, not free text.** The model must return JSON
  matching `GrowthStrategy`; Pydantic validation is the contract between AI and UI.
- **`context_used` is returned with every response** so you can inspect exactly
  what research the model saw (transparency for the demo).
- **Compare mode** runs the same brief + same research through two models
  concurrently; per-section, the UI lets you choose which model's answer to show.

### Setup

**1. Backend**

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env        # then paste your keys into .env
.venv/bin/uvicorn app.main:app --reload --port 8000
```

**2. Frontend**

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (proxies /api to :8000)
```

### Configuration (`backend/.env`)

| Variable | Required | Default | What it does |
|---|---|---|---|
| `OPENROUTER_API_KEY` | ✅ | — | The AI brain; everything needs this |
| `PRIMARY_MODEL` | | claude-sonnet-4 | Model used for generation |
| `COMPARE_MODEL` | | gpt-4o | Second model in compare mode |
| `FIRECRAWL_API_KEY` + `ENABLE_FIRECRAWL=true` | | off | Enables website scraping (yours + competitors') |
| `SERPER_API_KEY` + `ENABLE_SERPER=true` | | off | Enables competitor research |
| `SERPER_PLACES_LIMIT` | | 6 | How many competitors to fetch (20/request on `/maps`) |
| `COMPETITOR_SCRAPE_LIMIT` | | 5 | How many competitor websites to scrape (needs both toggles on) |
| `CORS_ORIGINS` | | localhost:5173 | Allowed frontend origins |

> Settings are cached at startup — **restart uvicorn after editing `.env`**
> (`--reload` only watches `.py` files).

The UI toggles ("Scrape website", "Research competitors") only appear when the
matching keys + flags are configured — `GET /api/config` tells the frontend
what's available.

### API

- `GET /api/health` — liveness
- `GET /api/config` — which features/models are available (drives the UI)
- `POST /api/generate` — one model → one strategy
- `POST /api/compare` — two models → two strategies side by side

### Costs per generation (all power-ups on, limits at 20/10)

| Service | Calls | Notes |
|---|---|---|
| Serper | 1 `/maps` + 10 `/reviews` | ~11 credits |
| Firecrawl | 1 (your site) + up to 10 (competitor sites) | ~11 credits |
| OpenRouter | 1 (or 2 in compare mode) | biggest cost driver; prompt grows with research |
