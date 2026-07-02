import { useEffect, useMemo, useRef, useState } from "react";
import { SECTIONS, parseEffort, EffortTag } from "./sections.jsx";
import { Icon } from "./icons.jsx";

const LETTERS = ["A", "B"];

// last path segment of an openrouter model id, e.g. "claude-haiku-4.5"
function shortModel(m) {
  return (m || "").split("/").pop();
}

export default function Report({ results }) {
  const compare = results.length > 1;
  const [author, setAuthor] = useState(0); // global model index
  const [overrides, setOverrides] = useState({}); // sectionId -> index
  const [open, setOpen] = useState(() => new Set());
  const [active, setActive] = useState("overview");
  const mainRef = useRef(null);

  const authorFor = (id) => (id in overrides ? overrides[id] : author);
  const stratFor = (id) => results[authorFor(id)].strategy;
  const heroStrat = results[author].strategy;

  // Sections that actually have content in at least one model.
  const visible = useMemo(
    () => SECTIONS.filter((sec) => results.some((r) => sec.has(r.strategy))),
    [results]
  );

  // Scrollspy: highlight the section currently in view.
  useEffect(() => {
    const ids = ["overview", ...visible.map((s) => s.id)];
    const els = ids.map((id) => document.getElementById(`sec-${id}`)).filter(Boolean);
    if (!els.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const seen = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (seen[0]) setActive(seen[0].target.id.replace("sec-", ""));
      },
      { rootMargin: "-20% 0px -70% 0px", threshold: 0 }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [visible, open]);

  const go = (id) => {
    if (id !== "overview") setOpen((o) => new Set(o).add(id));
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => {
      document
        .getElementById(`sec-${id}`)
        ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    });
  };

  const toggle = (id) =>
    setOpen((o) => {
      const n = new Set(o);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  return (
    <div className="report">
      <nav className="toc" aria-label="Plan contents">
        {compare && (
          <div className="toc-compare">
            <span className="toc-kicker">Author</span>
            <div className="ab">
              {results.map((r, i) => (
                <button
                  key={i}
                  className={author === i ? "on" : ""}
                  onClick={() => setAuthor(i)}
                  title={r.model}
                  aria-pressed={author === i}
                >
                  {LETTERS[i]}
                </button>
              ))}
            </div>
            <p className="ab-legend">
              {results.map((r, i) => (
                <span key={i}>
                  <b>{LETTERS[i]}</b> {shortModel(r.model)}
                </span>
              ))}
            </p>
          </div>
        )}
        <ul>
          <li>
            <button
              className={active === "overview" ? "on" : ""}
              onClick={() => go("overview")}
            >
              <span className="toc-ico">
                <Icon name="sparkle" />
              </span>{" "}
              Overview
            </button>
          </li>
          {visible.map((sec) => (
            <li key={sec.id}>
              <button
                className={active === sec.id ? "on" : ""}
                onClick={() => go(sec.id)}
              >
                <span className="toc-ico">
                  <Icon name={sec.icon} />
                </span>{" "}
                {sec.title}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <main className="report-main" ref={mainRef}>
        <ExecSummary
          strat={heroStrat}
          compare={compare}
          results={results}
          author={author}
          setAuthor={setAuthor}
        />

        {visible.map((sec) => {
          const idx = authorFor(sec.id);
          const s = results[idx].strategy;
          const present = sec.has(s);
          const isOpen = open.has(sec.id);
          return (
            <section className="card collapsible" id={`sec-${sec.id}`} key={sec.id}>
              <button
                className="sec-toggle"
                onClick={() => toggle(sec.id)}
                aria-expanded={isOpen}
              >
                <span className="sec-title">
                  <span className="ico">
                    <Icon name={sec.icon} />
                  </span>{" "}
                  {sec.title}
                </span>
                <span className="sec-right">
                  {!isOpen && present && (
                    <span className="teaser">{sec.teaser(s)}</span>
                  )}
                  <span className={`chev ${isOpen ? "up" : ""}`}>
                    <Icon name="chevron" />
                  </span>
                </span>
              </button>

              {isOpen && (
                <div className="sec-body">
                  {compare && (
                    <SectionAuthor
                      sectionId={sec.id}
                      results={results}
                      value={idx}
                      onChange={(v) =>
                        setOverrides((o) => ({ ...o, [sec.id]: v }))
                      }
                    />
                  )}
                  {present ? (
                    sec.render(s)
                  ) : (
                    <p className="dim">
                      {shortModel(results[idx].model)} didn't include this section.
                    </p>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </main>
    </div>
  );
}

function ExecSummary({ strat, compare, results, author, setAuthor }) {
  const actions = strat.priority_actions || [];
  const [done, setDone] = useState(() => new Set());
  const toggle = (i) =>
    setDone((d) => {
      const n = new Set(d);
      n.has(i) ? n.delete(i) : n.add(i);
      return n;
    });

  return (
    <section className="card exec" id="sec-overview">
      <div className="exec-head">
        <span className="eyebrow">Your growth plan</span>
        {compare && (
          <div className="ab">
            {results.map((r, i) => (
              <button
                key={i}
                className={author === i ? "on" : ""}
                onClick={() => setAuthor(i)}
                title={r.model}
                aria-pressed={author === i}
              >
                {LETTERS[i]}
              </button>
            ))}
          </div>
        )}
      </div>

      {strat.positioning && <p className="exec-positioning">{strat.positioning}</p>}

      {actions.length > 0 && (
        <div className="dofirst">
          <div className="dofirst-head">
            <h3>
              <span className="ico">
                <Icon name="rocket" />
              </span>{" "}
              Do this first
            </h3>
            <span className="progress">
              {done.size}/{actions.length} done
            </span>
          </div>
          <ol className="checklist">
            {actions.map((a, i) => {
              const e = parseEffort(a.effort);
              const checked = done.has(i);
              return (
                <li className={`task ${checked ? "checked" : ""}`} key={i}>
                  <button
                    className="checkbox"
                    onClick={() => toggle(i)}
                    aria-pressed={checked}
                    aria-label={checked ? "Mark not done" : "Mark done"}
                  >
                    {checked ? "✓" : ""}
                  </button>
                  <div className="task-body">
                    <div className="task-top">
                      <strong className="task-action">{a.action}</strong>
                      <EffortTag level={e.level} />
                    </div>
                    {a.why_now && <p className="dim">{a.why_now}</p>}
                    {a.expected_impact && (
                      <p className="step">
                        <span className="step-key good">Expected</span>{" "}
                        {a.expected_impact}
                      </p>
                    )}
                    {e.detail && (
                      <p className="meta-note">
                        <Icon name="clock" size={12} /> {e.detail}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}

function SectionAuthor({ results, value, onChange }) {
  return (
    <div className="sec-author">
      <span>Shown by</span>
      <div className="ab small">
        {results.map((r, i) => (
          <button
            key={i}
            className={value === i ? "on" : ""}
            onClick={() => onChange(i)}
            title={r.model}
            aria-pressed={value === i}
          >
            {LETTERS[i]} · {shortModel(r.model)}
          </button>
        ))}
      </div>
    </div>
  );
}
