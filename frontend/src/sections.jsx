// Section registry + per-section renderers for the growth report.
// One declarative list drives the table of contents, the collapsible sections,
// the teasers, and the per-section model comparison.
import { Icon } from "./icons.jsx";

// ---- effort parsing (models return "low" OR a verbose "low (owner: 2h…)") ----
export function parseEffort(raw) {
  if (!raw) return { level: null, detail: "" };
  const s = String(raw).trim();
  const m = s.toLowerCase().match(/\b(low|medium|high)\b/);
  if (!m) return { level: null, detail: s };
  const detail = s
    .replace(new RegExp(`^\\s*${m[1]}\\b[\\s:.,;–—-]*`, "i"), "")
    .trim()
    .replace(/^\((.*)\)$/, "$1")
    .trim();
  return { level: m[1], detail };
}

export function EffortTag({ level }) {
  if (!level) return null;
  const k = level.toLowerCase();
  return <span className={`effort ${k}`}>{k} effort</span>;
}

function EffortNote({ detail }) {
  if (!detail) return null;
  return (
    <p className="meta-note">
      <Icon name="clock" size={12} /> {detail}
    </p>
  );
}

function List({ items }) {
  return (
    <ul className="bullets">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}

// ---- individual section renderers ----
function Channels({ s }) {
  return (
    <div className="stack">
      {s.acquisition_channels.map((c, i) => {
        const e = parseEffort(c.effort);
        return (
          <div className="line-card" key={i}>
            <div className="line-head">
              <strong>{c.channel}</strong>
              <EffortTag level={e.level} />
            </div>
            {c.why_it_fits && <p className="dim">{c.why_it_fits}</p>}
            {c.first_step && (
              <p className="step">
                <span className="step-key">First step</span> {c.first_step}
              </p>
            )}
            <EffortNote detail={e.detail} />
          </div>
        );
      })}
    </div>
  );
}

function Offers({ s }) {
  return (
    <div className="stack">
      {s.offers.map((o, i) => {
        const e = parseEffort(o.effort);
        return (
          <div className="line-card" key={i}>
            <div className="line-head">
              <strong>{o.offer}</strong>
              <EffortTag level={e.level} />
            </div>
            {o.expected_impact && (
              <p className="step">
                <span className="step-key good">Impact</span> {o.expected_impact}
              </p>
            )}
            {o.margin_watchout && (
              <p className="watchout">
                <span className="step-key bad">Margin watch</span> {o.margin_watchout}
              </p>
            )}
            <EffortNote detail={e.detail} />
          </div>
        );
      })}
    </div>
  );
}

function Calendar({ s }) {
  return (
    <div className="calendar">
      {s.content_calendar.map((c, i) => (
        <div className="cal-item" key={i}>
          <div className="cal-head">
            <span className="pill">{c.week}</span>
            <span className="channel">{c.channel}</span>
          </div>
          <p className="idea">{c.idea}</p>
          <p className="cta">→ {c.cta}</p>
        </div>
      ))}
    </div>
  );
}

function Kpis({ s }) {
  return (
    <div className="kpis">
      {s.kpis_to_track.map((k, i) => (
        <div className="kpi" key={i}>
          <div className="kpi-metric">{k.metric}</div>
          {k.target && <div className="kpi-target">{k.target}</div>}
          {k.why && <p className="kpi-why">{k.why}</p>}
        </div>
      ))}
    </div>
  );
}

function Assets({ s }) {
  return (
    <div className="assets">
      {s.assets.map((a, i) => (
        <Asset key={i} asset={a} />
      ))}
    </div>
  );
}

function Asset({ asset }) {
  const copy = (e) => {
    navigator.clipboard?.writeText(asset.body);
    const b = e.currentTarget;
    const original = b.textContent;
    b.textContent = "Copied";
    setTimeout(() => {
      b.textContent = original;
    }, 1200);
  };
  return (
    <div className="asset">
      <div className="asset-head">
        <div>
          <strong>{asset.title}</strong>
          <span className="type">{asset.type}</span>
        </div>
        <button className="copy" onClick={copy}>
          Copy
        </button>
      </div>
      <pre className="asset-body">{asset.body}</pre>
    </div>
  );
}

function CompetitiveAnalysis({ s }) {
  const data = s.competitive_analysis;
  return (
    <div className="competitive">
      {data.market_overview && <p className="overview dim">{data.market_overview}</p>}

      {data.competitors.length > 0 && (
        <div className="comp-cards">
          {data.competitors.map((c, i) => (
            <div className="comp-card" key={i}>
              <div className="comp-head">
                <strong>{c.name}</strong>
                {c.rating != null && (
                  <span className="rating">
                    {c.rating}★
                    {c.review_count != null && <span className="rc"> {c.review_count}</span>}
                  </span>
                )}
              </div>
              <div className="sw">
                {c.strengths?.length > 0 && (
                  <div className="strengths">
                    <span className="sw-label">Loved</span>
                    <ul>
                      {c.strengths.map((x, j) => (
                        <li key={j}>{x}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {c.weaknesses?.length > 0 && (
                  <div className="weaknesses">
                    <span className="sw-label">Complained</span>
                    <ul>
                      {c.weaknesses.map((x, j) => (
                        <li key={j}>{x}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {data.gaps_to_exploit.length > 0 && (
        <>
          <p className="gaps-title">Gaps to exploit</p>
          <div className="gaps">
            {data.gaps_to_exploit.map((g, i) => (
              <div className="gap" key={i}>
                <span className="arrow">↗</span>
                <p>{g}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {data.how_to_differentiate.length > 0 && (
        <>
          <p className="diff-title">How to stand out</p>
          <ul className="diff">
            {data.how_to_differentiate.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

// ---- the registry (order = reading order in the report + TOC) ----
export const SECTIONS = [
  {
    id: "customers",
    title: "Customer insights",
    icon: "lightbulb",
    has: (s) => s.target_customer_insights?.length > 0,
    teaser: (s) => `${s.target_customer_insights.length} insights`,
    render: (s) => <List items={s.target_customer_insights} />,
  },
  {
    id: "competitors",
    title: "Competitive intel",
    icon: "search",
    has: (s) => !!s.competitive_analysis,
    teaser: (s) => {
      const c = s.competitive_analysis;
      return `${c.competitors.length} rivals · ${c.gaps_to_exploit.length} gaps from real reviews`;
    },
    render: (s) => <CompetitiveAnalysis s={s} />,
  },
  {
    id: "channels",
    title: "Acquisition channels",
    icon: "megaphone",
    has: (s) => s.acquisition_channels?.length > 0,
    teaser: (s) => `${s.acquisition_channels.length} ways to get customers`,
    render: (s) => <Channels s={s} />,
  },
  {
    id: "offers",
    title: "Offers",
    icon: "gift",
    has: (s) => s.offers?.length > 0,
    teaser: (s) => `${s.offers.length} promotions, margins checked`,
    render: (s) => <Offers s={s} />,
  },
  {
    id: "partnerships",
    title: "Local partnerships",
    icon: "users",
    has: (s) => s.partnerships?.length > 0,
    teaser: (s) => `${s.partnerships.length} partner ideas`,
    render: (s) => <List items={s.partnerships} />,
  },
  {
    id: "calendar",
    title: "Content calendar",
    icon: "calendar",
    has: (s) => s.content_calendar?.length > 0,
    teaser: (s) => `${s.content_calendar.length} weeks planned`,
    render: (s) => <Calendar s={s} />,
  },
  {
    id: "kpis",
    title: "Know if it's working",
    icon: "chart",
    has: (s) => s.kpis_to_track?.length > 0,
    teaser: (s) => `${s.kpis_to_track.length} numbers to watch`,
    render: (s) => <Kpis s={s} />,
  },
  {
    id: "assets",
    title: "Ready-to-use assets",
    icon: "pen",
    has: (s) => s.assets?.length > 0,
    teaser: (s) => `${s.assets.length} ready to copy-paste`,
    render: (s) => <Assets s={s} />,
  },
];
