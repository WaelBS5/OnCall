import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  CircleHelp,
  Database,
  FileText,
  GitBranch,
  Layers,
  Monitor,
  Network,
  Server,
  Target,
} from "lucide-react";
import { limit, type Move } from "./engine";
import type { Incident } from "./incidents";
import { Budget, label, Modal, Severity, type Props } from "./shared";
const categories = {
  Logs: FileText,
  Metrics: ChartNoAxesCombined,
  Traces: GitBranch,
  Deployments: Layers,
};
function Topology({ c }: { c: Incident }) {
  const split = c.nodes.length === 5;
  const positions = split
    ? [
        [17, 20],
        [50, 20],
        [83, 20],
        [50, 80],
        [83, 80],
      ]
    : [
        [17, 20],
        [83, 20],
        [83, 80],
        [17, 80],
      ];
  return (
    <div className="map">
      <span className="sr">
        {c.edges
          .map(([from, to]) => c.nodes[from][0] + " to " + c.nodes[to][0])
          .join(". ")}
      </span>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {c.edges.map(([from, to]) => {
          const [x, y] = positions[from],
            [u, v] = positions[to];
          return <path key={to} d={`M${x} ${y} V${(y + v) / 2} H${u} V${v}`} />;
        })}
      </svg>
      {c.nodes.map(([name, status], i) => {
        const Icon =
          i === 0
            ? Monitor
            : [
                  "Ledger",
                  "Database",
                  "Primary",
                  "Replica",
                  "PostgreSQL",
                  "Map store",
                ].includes(name)
              ? Database
              : name === "Cache" || name === "Redis" || name === "Queue"
                ? Layers
                : Server;
        return (
          <div
            key={name}
            className="node"
            style={{ left: positions[i][0] + "%", top: positions[i][1] + "%" }}
          >
            <Icon size={18} />
            <strong>{name}</strong>
            <small className={status === "Healthy" ? "good" : "bad"}>
              {status}
            </small>
            {i > 0 && (
              <span
                aria-hidden
                className={
                  (split && i >= 3) || (!split && i === 2)
                    ? "down"
                    : !split && i === 3
                      ? "left"
                      : "right"
                }
              >
                ›
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
export function Workspace({
  a,
  c,
  dispatch,
  back,
  help,
}: Props & {
  dispatch: (m: Move) => void;
  back: () => void;
  help: () => void;
}) {
  const [filter, setFilter] = useState("All"),
    [detail, setDetail] = useState(""),
    [diagnose, setDiagnose] = useState(false);
  const journal = filter === "Journal";
  const journalButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.isComposing ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.defaultPrevented ||
        document.querySelector("dialog[open]")
      )
        return;
      if (e.key.toLowerCase() === "d") setDiagnose(true);
      if (e.key.toLowerCase() === "j") {
        journalButton.current?.click();
        journalButton.current?.focus();
        journalButton.current?.scrollIntoView({ block: "center" });
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const items = journal
    ? a.opened.map((id) => c.queries.find((q) => q[0] === id)!)
    : c.queries.filter((q) => filter === "All" || q[1] === filter);
  return (
    <>
      <header className="bar">
        <div className="wide row">
          <button className="icon" onClick={back} aria-label="Back">
            <ArrowLeft />
          </button>
          <strong>{label(a)}</strong>
          <button className="icon" onClick={help} aria-label="How to Play">
            <CircleHelp size={19} />
          </button>
          <Budget used={a.opened.length} />
          <button
            className="primary"
            title="Diagnose (D)"
            aria-keyshortcuts="d"
            onClick={() => setDiagnose(true)}
          >
            <Target size={18} />
            Diagnose
          </button>
        </div>
      </header>
      <main className="wide workspace">
        <section>
          <div className="flex">
            <Severity c={c} />
            <small>
              {c.company} · {c.time} UTC
            </small>
          </div>
          <h1>{c.title}</h1>
          <p>{c.brief}</p>
          <div className="metrics">
            {c.metrics.map(([name, value], i) => (
              <div key={name}>
                <small>{name}</small>
                <b className={i === 2 ? "good" : "bad"}>{value}</b>
              </div>
            ))}
          </div>
          <div className="card architecture">
            <h3>
              <Network size={18} />
              Request path
            </h3>
            <Topology c={c} />
          </div>
          <p className="hint">
            Reveal up to six clues, diagnose the cause, then choose a fix.
            Rereading is free.
          </p>
        </section>
        <section className="card evidence">
          <div className="row">
            <h2>Evidence</h2>
            <button
              ref={journalButton}
              aria-keyshortcuts="j"
              title="Toggle journal (J)"
              aria-pressed={journal}
              onClick={() => {
                setFilter(journal ? "All" : "Journal");
                setDetail("");
              }}
            >
              <BookOpen size={16} />
              {journal ? "All queries" : "Journal (" + a.opened.length + ")"}
            </button>
          </div>
          {!journal && (
            <div className="filters">
              {["All", ...Object.keys(categories)].map((f) => (
                <button
                  key={f}
                  aria-pressed={filter === f}
                  onClick={() => {
                    setFilter(f);
                    setDetail("");
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          )}
          <div role="status">
            {a.opened.length === limit
              ? "No credits left. Review your journal or diagnose."
              : !items.length
                ? "Your revealed clues will appear here."
                : ""}
          </div>
          {items.map(([id, cat, target, title, content]) => {
            const Icon = categories[cat],
              read = a.opened.includes(id),
              expanded = id === detail;
            return (
              <div key={id} className="query">
                <button
                  disabled={!read && a.opened.length === limit}
                  aria-expanded={expanded}
                  onClick={(e) => {
                    if (!read) dispatch(["open", id]);
                    setDetail(expanded ? "" : id);
                    const row = e.currentTarget.parentElement;
                    requestAnimationFrame(() =>
                      row?.scrollIntoView({ block: "nearest" }),
                    );
                  }}
                >
                  <Icon size={19} />
                  <span>
                    <small>
                      {cat} · {target}
                    </small>
                    {title}
                  </span>
                  {read ? (
                    <span className="good">
                      <Check size={15} />
                      {expanded ? "Hide" : "Read"}
                    </span>
                  ) : (
                    <span>Reveal · 1 credit</span>
                  )}
                </button>
                {expanded && read && <pre aria-live="polite">{content}</pre>}
              </div>
            );
          })}
        </section>
      </main>
      {diagnose && (
        <Diagnosis
          a={a}
          c={c}
          dispatch={dispatch}
          close={() => setDiagnose(false)}
        />
      )}
    </>
  );
}
function Diagnosis({
  a,
  c,
  dispatch,
  close,
}: Props & { dispatch: (m: Move) => void; close: () => void }) {
  const [review, setReview] = useState(false);
  const fields = ["cause", "fix"] as const;
  return (
    <Modal
      key={String(review)}
      title={review ? "Confirm response" : "Diagnose incident"}
      close={close}
    >
      {fields.map((field, i) => {
        const options = i ? c.fixes : c.causes;
        return (
          <fieldset key={field} disabled={i === 1 && !a.cause}>
            <legend>{i ? "2. Mitigation" : "1. Root cause"}</legend>
            {review ? (
              <p>{options.find((o) => o[0] === a[field])?.[1]}</p>
            ) : (
              options.map(([id, title]) => (
                <label key={id}>
                  <input
                    type="radio"
                    name={field}
                    checked={a[field] === id}
                    onChange={() => dispatch([field, id])}
                  />
                  {title}
                </label>
              ))
            )}
          </fieldset>
        );
      })}
      {review && (
        <p>
          {a.practice
            ? "This will reveal the solution."
            : "Your daily submission is final. You cannot retry."}
        </p>
      )}
      <div className="row">
        <button onClick={review ? () => setReview(false) : close}>
          {review ? "Edit choices" : "Back to evidence"}
        </button>
        <button
          className="primary"
          disabled={!a.cause || !a.fix}
          onClick={() => (review ? dispatch(["submit"]) : setReview(true))}
        >
          {review ? "Submit response" : "Review"}
          <ChevronRight size={17} />
        </button>
      </div>
    </Modal>
  );
}
