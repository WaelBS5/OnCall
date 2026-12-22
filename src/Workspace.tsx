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
  Pin,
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
function Topology({
  c,
  selected,
  inspect,
}: {
  c: Incident;
  selected: string;
  inspect: (name: string) => void;
}) {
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
          <button
            aria-pressed={selected === name}
            onClick={() => inspect(name)}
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
          </button>
        );
      })}
    </div>
  );
}
export function Workspace({
  a,
  c,
  shared,
  dispatch,
  back,
  help,
}: Props & {
  shared?: number;
  dispatch: (m: Move) => void;
  back: () => void;
  help: () => void;
}) {
  const [filter, setFilter] = useState("All"),
    [detail, setDetail] = useState(""),
    [diagnose, setDiagnose] = useState(false);
  const [service, setService] = useState("");
  const exhausted = a.opened.length === limit || shared === 0;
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
  function inspect(name: string) {
    setService(name);
    setFilter("All");
    setDetail("");
    if (name) journalButton.current?.scrollIntoView({ block: "center" });
  }
  const items = journal
    ? a.opened.map((id) => c.queries.find((q) => q[0] === id)!)
    : c.queries.filter((q) =>
        service
          ? q[2] === service ||
            (service === c.nodes[0][0] && q[2] === c.nodes[1][0]) ||
            (service === "Checkout" && q[2] === "Payments") ||
            (service === "Client" && q[2] === "Gateway")
          : filter === "All" || q[1] === filter,
      );
  return (
    <>
      <header className="bar">
        <div className="wide row">
          <button className="icon" onClick={back} aria-label="Back">
            <ArrowLeft />
          </button>
          <strong>
            {shared === undefined ? label(a) : "Shift · " + shared + " left"}
          </strong>
          <button className="icon" onClick={help} aria-label="How to Play">
            <CircleHelp size={19} />
          </button>
          {shared === undefined ? (
            <Budget used={a.opened.length} />
          ) : (
            <small className="amber">
              {Math.min(shared, 6 - a.opened.length)} here
            </small>
          )}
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
          <small className="amber">
            {c.discipline} · {c.level}
          </small>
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
              Request path · Select a service
            </h3>
            <Topology c={c} selected={service} inspect={inspect} />
          </div>
          <p className="hint">
            {shared !== undefined ? "Shift pool: " + shared + " credits. " : ""}
            Reveal up to six clues, diagnose the cause, then choose a fix. Pin
            findings and cite up to two in your diagnosis. Rereading is free.
          </p>
          {a.opened.length > 0 && (
            <div className="trail">
              <h3>Investigation timeline</h3>
              {a.opened.map((id, i) => (
                <button
                  key={id}
                  onClick={() => {
                    setFilter("Journal");
                    setService("");
                    setDetail(id);
                    requestAnimationFrame(() =>
                      document
                        .getElementById("query-" + id)
                        ?.scrollIntoView({ block: "center" }),
                    );
                  }}
                >
                  <small>0{i + 1}</small>
                  {c.queries.find((q) => q[0] === id)![3]}
                  {a.pins.includes(id) && <Pin size={14} />}
                </button>
              ))}
            </div>
          )}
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
                setService("");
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
                  aria-pressed={!service && filter === f}
                  onClick={() => {
                    setService("");
                    setFilter(f);
                    setDetail("");
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          )}
          {service && (
            <button onClick={() => inspect("")}>
              {service} · Related queries ×
            </button>
          )}
          <div role="status">
            {exhausted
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
              <div id={"query-" + id} key={id} className="query">
                <button
                  disabled={!read && exhausted}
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
                {expanded && read && (
                  <>
                    <Signal
                      category={cat}
                      text={content}
                      target={target}
                      time={c.time}
                    />
                    <button
                      className="pin"
                      aria-pressed={a.pins.includes(id)}
                      onClick={() => dispatch(["pin", id])}
                    >
                      <Pin size={15} />
                      {a.pins.includes(id) ? "Unpin" : "Pin evidence"}
                    </button>
                  </>
                )}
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
      <fieldset>
        <legend>3. Supporting evidence · {a.cited.length}/2</legend>
        {!a.opened.length && (
          <p>No evidence yet. A blind solve earns at most 80.</p>
        )}
        {review && !a.cited.length && a.opened.length > 0 && (
          <p>No clues cited.</p>
        )}
        {(review ? a.cited : a.opened).map((id) => {
          const q = c.queries.find((q) => q[0] === id)!;
          return (
            <label key={id}>
              {!review && (
                <input
                  type="checkbox"
                  checked={a.cited.includes(id)}
                  disabled={!a.cited.includes(id) && a.cited.length === 2}
                  onChange={() => dispatch(["cite", id])}
                />
              )}
              {a.pins.includes(id) && <Pin size={14} />} {q[2]} · {q[3]}
            </label>
          );
        })}
      </fieldset>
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
function Signal({
  category,
  text,
  target,
  time,
}: {
  category: string;
  text: string;
  target: string;
  time: string;
}) {
  const rows = text.split("\n");
  const values = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(%|ms|\/s|s\b|×)/g)];
  const unit = values[0]?.[2];
  const samples = values.filter((m) => m[2] === unit);
  return (
    <div className="signal" aria-live="polite">
      <small>
        {time} UTC · {target} / {category}
      </small>
      {category === "Metrics" &&
        samples.map(([value, n], i) => (
          <div className="plot" key={i}>
            <meter
              min={0}
              max={
                unit === "%" ? 100 : Math.max(...samples.map((v) => +v[1])) || 1
              }
              value={+n}
            />
            {value}
          </div>
        ))}
      <pre>
        {rows.map((row, i) => (
          <span
            key={i}
            className={
              category === "Deployments"
                ? row.startsWith("-")
                  ? "bad"
                  : "good"
                : ""
            }
          >
            {category === "Logs"
              ? "› "
              : category === "Traces"
                ? "↳ "
                : category === "Deployments" && !row.match(/^[+-]/)
                  ? "Δ "
                  : ""}
            {row}
            {"\n"}
          </span>
        ))}
      </pre>
    </div>
  );
}
