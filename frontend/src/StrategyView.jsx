function Section({ title, icon, children }) {
  return (
    <section className="card">
      <h3>
        <span className="ico">{icon}</span> {title}
      </h3>
      {children}
    </section>
  );
}

// Models sometimes return a clean "low" and sometimes a verbose
// "low (owner: 2h to approve; VA: 3h to build)". Split the level from the rest
// so the pill stays short and the detail wraps in its own line.
function parseEffort(raw) {
  if (!raw) return { level: null, detail: "" };
  const s = String(raw).trim();
  const m = s.toLowerCase().match(/\b(low|medium|high)\b/);
  if (!m) return { level: null, detail: s };
  let detail = s
    .replace(new RegExp(`^\\s*${m[1]}\\b[\\s:.,;–—-]*`, "i"), "")
    .trim()
    .replace(/^\((.*)\)$/, "$1")
    .trim();
  return { level: m[1], detail };
}

function EffortTag({ level }) {
  if (!level) return null;
  const k = level.toLowerCase();
  return <span className={`effort ${k}`}>{k} effort</span>;
}

function EffortNote({ detail }) {
  if (!detail) return null;
  return <p className="meta-note">⏱ {detail}</p>;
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

export default function StrategyView({ strategy }) {
  if (!strategy) return null;
  const s = strategy;

  return (
    <div className="strategy">
      <Section title="Positioning" icon="🎯">
        <p>{s.positioning}</p>
      </Section>

      {s.priority_actions?.length > 0 && <Playbook actions={s.priority_actions} />}

      <Section title="Customer insights" icon="🧠">
        <List items={s.target_customer_insights} />
      </Section>

      {s.competitive_analysis && <CompetitiveAnalysis data={s.competitive_analysis} />}

      <Section title="Acquisition channels" icon="📣">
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
      </Section>

      <Section title="Offers" icon="🎁">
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
      </Section>

      <Section title="Local partnerships" icon="🤝">
        <List items={s.partnerships} />
      </Section>

      <Section title="Content calendar" icon="🗓️">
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
      </Section>

      {s.kpis_to_track?.length > 0 && (
        <Section title="Know if it's working" icon="📊">
          <div className="kpis">
            {s.kpis_to_track.map((k, i) => (
              <div className="kpi" key={i}>
                <div className="kpi-metric">{k.metric}</div>
                {k.target && <div className="kpi-target">{k.target}</div>}
                {k.why && <p className="kpi-why">{k.why}</p>}
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="Ready-to-use assets" icon="✍️">
        <div className="assets">
          {s.assets.map((a, i) => (
            <Asset key={i} asset={a} />
          ))}
        </div>
      </Section>
    </div>
  );
}

function Playbook({ actions }) {
  return (
    <section className="card playbook">
      <h3>
        <span className="ico">🚀</span> Do this first{" "}
        <span className="src">priority order</span>
      </h3>
      <ol className="pa-list">
        {actions.map((a, i) => {
          const e = parseEffort(a.effort);
          return (
            <li className="pa" key={i}>
              <span className="pa-num">{i + 1}</span>
              <div className="pa-body">
                <div className="pa-top">
                  <strong className="pa-action">{a.action}</strong>
                  <EffortTag level={e.level} />
                </div>
                {a.why_now && <p className="dim">{a.why_now}</p>}
                {a.expected_impact && (
                  <p className="step">
                    <span className="step-key good">Expected</span> {a.expected_impact}
                  </p>
                )}
                <EffortNote detail={e.detail} />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function CompetitiveAnalysis({ data }) {
  return (
    <section className="card competitive">
      <h3>
        <span className="ico">🔍</span> Competitive intel{" "}
        <span className="src">mined from Google Maps reviews</span>
      </h3>
      <p className="overview dim">{data.market_overview}</p>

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
              <div className="strengths">
                <span className="sw-label">Loved</span>
                <ul>
                  {c.strengths.map((x, j) => (
                    <li key={j}>{x}</li>
                  ))}
                </ul>
              </div>
              <div className="weaknesses">
                <span className="sw-label">Complained</span>
                <ul>
                  {c.weaknesses.map((x, j) => (
                    <li key={j}>{x}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </div>

      <p className="gaps-title">Gaps to exploit</p>
      <div className="gaps">
        {data.gaps_to_exploit.map((g, i) => (
          <div className="gap" key={i}>
            <span className="arrow">↗</span>
            <p>{g}</p>
          </div>
        ))}
      </div>

      <p className="diff-title">How to stand out</p>
      <ul className="diff">
        {data.how_to_differentiate.map((d, i) => (
          <li key={i}>{d}</li>
        ))}
      </ul>
    </section>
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
