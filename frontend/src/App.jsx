import { useEffect, useRef, useState } from "react";
import { getConfig, generate, compare } from "./api";
import Report from "./Report.jsx";
import { Icon } from "./icons.jsx";

const DEMO = {
  business_type: "Specialty coffee café",
  city: "Alicante",
  website: "https://abracadabra.example",
  target_customer:
    "Remote workers and students looking for a quiet, cosy place to work with good coffee",
  pain_point:
    "We have loyal regulars but very few new customers, and mornings are slow",
  language: "es",
};

const EMPTY = {
  business_type: "",
  city: "",
  website: "",
  target_customer: "",
  pain_point: "",
  language: "es",
};

function readTheme() {
  try {
    return localStorage.getItem("lbga-theme") === "daylight" ? "daylight" : "midnight";
  } catch {
    return "midnight";
  }
}

function buildSteps({ useFirecrawl, useSerper, website, compareMode }) {
  const steps = ["Reading your brief"];
  if (useFirecrawl && website) steps.push("Reading your website");
  if (useSerper) {
    steps.push("Finding nearby competitors");
    steps.push("Mining their Google reviews");
    if (useFirecrawl) steps.push("Reading competitor websites");
    steps.push("Spotting gaps to exploit");
  }
  steps.push(compareMode ? "Asking two AI models" : "Drafting your plan");
  steps.push("Writing ready-to-use assets");
  return steps;
}

export default function App() {
  const [form, setForm] = useState(DEMO);
  const [cfg, setCfg] = useState(null);
  const [theme, setTheme] = useState(readTheme);
  const [briefOpen, setBriefOpen] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [useFirecrawl, setUseFirecrawl] = useState(false);
  const [useSerper, setUseSerper] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [steps, setSteps] = useState([]);
  const [genStep, setGenStep] = useState(0);
  const [error, setError] = useState(null);
  const [results, setResults] = useState(null); // [{model, strategy}]
  const [failures, setFailures] = useState([]); // [{model, error}]
  const timer = useRef(null);

  useEffect(() => {
    getConfig()
      .then(setCfg)
      .catch(() => setCfg(null));
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("lbga-theme", theme);
    } catch {}
  }, [theme]);

  // Advance the live "what I'm doing" status while generating.
  useEffect(() => {
    if (!loading) {
      clearInterval(timer.current);
      return;
    }
    timer.current = setInterval(() => {
      setGenStep((g) => Math.min(g + 1, steps.length - 1));
    }, 2600);
    return () => clearInterval(timer.current);
  }, [loading, steps.length]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setResults(null);
    setFailures([]);
    setSteps(buildSteps({ useFirecrawl, useSerper, website: form.website, compareMode }));
    setGenStep(0);
    setLoading(true);
    const payload = { ...form, use_firecrawl: useFirecrawl, use_serper: useSerper };
    try {
      if (compareMode) {
        const data = await compare(payload);
        const ok = [];
        const bad = [];
        for (const r of data.results || []) {
          if (r.error) bad.push(r);
          else ok.push(r);
        }
        if (!ok.length) throw new Error(bad.map((b) => b.error).join(" · ") || "Both models failed");
        setResults(ok);
        setFailures(bad);
      } else {
        const data = await generate(payload);
        setResults([{ model: data.model, strategy: data.strategy }]);
      }
      setBriefOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const summary = [form.business_type, form.city, form.language.toUpperCase()]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="app">
      <div className="topbar">
        <div className="wordmark">
          <span className="mark">↗</span> Growth Agent
        </div>
        <div className="themeswitch" role="group" aria-label="Theme">
          <button
            className={theme === "midnight" ? "on" : ""}
            onClick={() => setTheme("midnight")}
            aria-pressed={theme === "midnight"}
          >
            <span className="swatch midnight" /> Midnight
          </button>
          <button
            className={theme === "daylight" ? "on" : ""}
            onClick={() => setTheme("daylight")}
            aria-pressed={theme === "daylight"}
          >
            <span className="swatch daylight" /> Daylight
          </button>
        </div>
      </div>

      {/* Brief: full when open, slim strip once a plan exists */}
      {briefOpen ? (
        <>
          {!results && (
            <header className="hero">
              <p className="eyebrow">Local business growth agent</p>
              <h1>
                A growth plan for the business <em>next door</em>.
              </h1>
              <p className="lede">
                Tell me about a local business. I'll mine real competitor reviews,
                find the gaps, and hand back a prioritized plan with ready-to-send
                assets.
              </p>
            </header>
          )}

          <form className="card console" onSubmit={onSubmit}>
            <div className="row">
              <label className="console-label">
                Business type
                <input
                  className="field"
                  value={form.business_type}
                  onChange={set("business_type")}
                  required
                />
              </label>
              <label className="console-label">
                City
                <input
                  className="field"
                  value={form.city}
                  onChange={set("city")}
                  required
                />
              </label>
            </div>

            <label className="console-label">
              Target customer
              <input
                className="field"
                value={form.target_customer}
                onChange={set("target_customer")}
                placeholder="Who do you most want to reach?"
                required
              />
            </label>

            <label className="console-label">
              What's holding you back?
              <textarea
                className="field"
                value={form.pain_point}
                onChange={set("pain_point")}
                placeholder="The #1 problem you'd like to fix"
                required
              />
            </label>

            <button
              type="button"
              className="drawer-toggle"
              onClick={() => setDetailsOpen((v) => !v)}
              aria-expanded={detailsOpen}
            >
              <span className={`chev ${detailsOpen ? "up" : ""}`}>
                <Icon name="chevron" />
              </span>{" "}
              Add detail & power-ups
            </button>

            {detailsOpen && (
              <div className="drawer">
                <label className="console-label">
                  Website <span className="opt">(optional)</span>
                  <input
                    className="field"
                    value={form.website}
                    onChange={set("website")}
                    placeholder="https://"
                  />
                </label>

                <div className="controls">
                  <div className="seg">
                    <span className="seg-label">Output language</span>
                    <div className="toggle">
                      <button
                        type="button"
                        className={form.language === "es" ? "on" : ""}
                        onClick={() => setForm({ ...form, language: "es" })}
                        aria-pressed={form.language === "es"}
                      >
                        Español
                      </button>
                      <button
                        type="button"
                        className={form.language === "en" ? "on" : ""}
                        onClick={() => setForm({ ...form, language: "en" })}
                        aria-pressed={form.language === "en"}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  <label className="check">
                    <input
                      type="checkbox"
                      checked={compareMode}
                      onChange={(e) => setCompareMode(e.target.checked)}
                    />
                    Compare two models
                  </label>

                  {cfg?.firecrawl_enabled && (
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={useFirecrawl}
                        onChange={(e) => setUseFirecrawl(e.target.checked)}
                      />
                      Scrape website
                    </label>
                  )}
                  {cfg?.serper_enabled && (
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={useSerper}
                        onChange={(e) => setUseSerper(e.target.checked)}
                      />
                      Research competitors
                    </label>
                  )}
                </div>
              </div>
            )}

            <div className="actions">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Generating…" : "Generate growth plan"}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setForm(DEMO)}
                disabled={loading}
              >
                Café Abracadabra demo
              </button>
              {results && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => setBriefOpen(false)}
                  disabled={loading}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </>
      ) : (
        <div className="brief-strip">
          <div className="brief-sum">
            <span className="ico">
              <Icon name="store" />
            </span>{" "}
            {summary}
          </div>
          <button className="btn small" onClick={() => setBriefOpen(true)}>
            Edit brief
          </button>
        </div>
      )}

      {error && (
        <div className="notice error" role="alert">
          <Icon name="alert" /> {error}
        </div>
      )}

      {loading && <Generating steps={steps} current={genStep} />}

      {!loading && failures.length > 0 && (
        <div className="notice warn-note" role="status">
          <Icon name="alert" />{" "}
          {failures.map((f) => `${f.model} failed`).join(" · ")} — showing the rest.
        </div>
      )}

      {!loading && results && <Report results={results} />}
    </div>
  );
}

function Generating({ steps, current }) {
  return (
    <div className="card generating" role="status" aria-live="polite">
      <div className="gen-head">
        <span className="pulse" /> Working on your plan…
      </div>
      <ul className="gen-steps">
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "active" : "pending";
          return (
            <li className={`gen-step ${state}`} key={i}>
              <span className="gen-dot">{state === "done" ? "✓" : ""}</span>
              {s}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
