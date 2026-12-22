import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  CircleHelp,
  Copy,
  Database,
  Download,
  FileText,
  Flame,
  GitBranch,
  Layers,
  Monitor,
  Network,
  Radio,
  RotateCcw,
  Search,
  Server,
  ShieldCheck,
  Siren,
  Target,
  TriangleAlert,
  Wrench,
  X,
} from "lucide-react";
import { cases, type Incident } from "./incidents";
import {
  daily,
  fresh,
  limit,
  move,
  share,
  streak,
  utc,
  validate,
  type Attempt,
  type Move,
} from "./engine";
import { load, save, temporary } from "./storage";
import { downloadCard } from "./scorecard";
import Sky from "./Sky";
import "@fontsource-variable/inter/index.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./styles.css";

validate(cases);
const categories = {
  Logs: FileText,
  Metrics: ChartNoAxesCombined,
  Traces: GitBranch,
  Deployments: Layers,
};
const label = (a: Attempt) =>
  a.practice ? "Practice" : "Daily #" + daily(a.date).number;
const startLabel = (a: Attempt | null) =>
  a?.result ? "View result" : a ? "Resume" : "Investigate";
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogBody">
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Help() {
  return (
    <>
      <p>Production is down. Work out what broke and how to restore service.</p>
      <h3>1. Investigate</h3>
      <p>
        The map and symptoms are free. Reveal up to six of eight queries. Reread
        them in your journal for free. There’s no timer.
      </p>
      <h3>2. Diagnose and mitigate</h3>
      <p>
        Pick a cause and a fix whenever you’re ready. Change your mind until you
        confirm. Daily submissions are final.
      </p>
      <h3>3. Score up to 100</h3>
      <p>
        Earn 70 for the cause and 20 for the fix. With a correct cause, earn
        another 10 × unused credits ÷ 6, rounded down. Even a blind guess can
        score 100.
      </p>
      <p>
        Resolve both parts on consecutive UTC days to build a streak. Progress
        stays in this browser. The {cases.length} incidents repeat every{" "}
        {cases.length} days. Practice can be replayed and never affects your
        streak.
      </p>
    </>
  );
}
function Brand() {
  return (
    <span className="brand">
      <img alt="" src="./signal.svg" />
      ONCALL
    </span>
  );
}
function Severity({ c }: { c: Incident }) {
  return (
    <span className={"severity s" + c.severity}>
      <TriangleAlert size={14} /> SEV-{c.severity}
    </span>
  );
}
function Budget({ used }: { used: number }) {
  return (
    <span aria-live="polite" className="budget">
      <span className="ticks">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} className={i < limit - used ? "lit" : ""} />
        ))}
      </span>
      {limit - used}/6 credits
    </span>
  );
}
function App() {
  const [date, setDate] = useState(utc()),
    [practice, setPractice] = useState(false),
    [help, setHelp] = useState(false);
  const [a, setAttempt] = useState<Attempt | null>(null);
  const [, refresh] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setDate(utc()), 5000);
    function sync() {
      setAttempt((prev) =>
        prev
          ? load(
              prev.date,
              cases.find((c) => c.id === prev.id),
              prev.practice,
            ) || prev
          : null,
      );
      setDate(utc());
      refresh((i) => i + 1);
    }
    window.addEventListener("storage", sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const { incident, number } = daily(date);
  const c = cases.find((x) => x.id === a?.id) || incident;
  const wins = streak(date, (d) => load(d));
  function home(p = false) {
    setDate(utc());
    setPractice(p);
    setAttempt(null);
    window.scrollTo(0, 0);
  }
  function start(game: Incident, reset = false) {
    const current = utc();
    if (!reset && date !== current) {
      home(practice);
      return;
    }
    const saved = reset ? null : load(date, game, practice);
    const state = saved || fresh(game, date, practice);
    if (!saved) save(state);
    setAttempt(state);
    window.scrollTo(0, 0);
  }
  function dispatch(m: Move) {
    if (!a) return;
    const prev = load(a.date, c, a.practice) || a;
    const next = move(c, prev, m);
    if (next !== prev) save(next);
    setAttempt(next);
    if (next.result) window.scrollTo(0, 0);
  }
  return (
    <>
      {temporary && (
        <div role="alert">
          Storage unavailable. Progress lasts only until reload.
        </div>
      )}
      {a && !a.result ? (
        <Workspace
          a={a}
          c={c}
          dispatch={dispatch}
          back={() => home(a.practice)}
          help={() => setHelp(true)}
        />
      ) : (
        <>
          <header>
            <div className="wrap row">
              <button className="plain" onClick={() => home()}>
                <Brand />
              </button>
              <nav>
                <button aria-pressed={!practice} onClick={() => home()}>
                  Daily
                </button>
                <button aria-pressed={practice} onClick={() => home(true)}>
                  Practice
                </button>
              </nav>
              <button
                className="help"
                aria-label="How to Play"
                onClick={() => setHelp(true)}
              >
                <CircleHelp size={18} />
                How to Play
              </button>
            </div>
          </header>
          {a ? (
            <Results
              a={a}
              c={c}
              wins={wins}
              home={home}
              reset={() => start(c, true)}
            />
          ) : (
            <main>
              <section className="hero">
                <Sky />
                <div className="wrap">
                  <div className="eyebrow">
                    <Radio size={18} />
                    {practice ? "Training mode" : "Daily incident challenge"}
                  </div>
                  <h1>
                    {practice ? (
                      <>
                        Practice <em>incidents.</em>
                      </>
                    ) : (
                      <>
                        Production is down.
                        <br />
                        <em>You're on call.</em>
                      </>
                    )}
                  </h1>
                  <p>
                    {practice
                      ? "Explore other scenarios without risking your daily streak."
                      : "Investigate the signals, find the root cause, and restore service in six moves or fewer."}
                  </p>
                </div>
              </section>
              <div className={"wrap landing" + (practice ? " archive" : "")}>
                {(practice
                  ? cases.filter((x) => x !== incident)
                  : [incident]
                ).map((game) => {
                  const progress = load(date, game, practice);
                  return (
                    <article className="card incident" key={game.id}>
                      <div className="summary">
                        <div className="flex">
                          <span className="eyebrow">
                            {practice ? (
                              <Layers size={16} />
                            ) : (
                              <CalendarDays size={16} />
                            )}
                            {practice
                              ? game.company
                              : "Daily incident #" + number}
                          </span>
                          <Severity c={game} />
                        </div>
                        <h2>{game.title}</h2>
                        <p>{game.brief}</p>
                      </div>
                      <div className="launch">
                        {practice && (
                          <small>
                            {progress?.result
                              ? progress.result.points +
                                "/100 · " +
                                progress.result.outcome
                              : progress
                                ? progress.opened.length + "/6 spent"
                                : "Unplayed"}
                          </small>
                        )}
                        <button className="primary" onClick={() => start(game)}>
                          {startLabel(progress)}
                          <ArrowRight size={20} />
                        </button>
                      </div>
                    </article>
                  );
                })}
                {!practice && (
                  <div className="rules">
                    {(
                      [
                        [Search, "6", "Investigations"],
                        [Target, "1", "Diagnosis"],
                        [Wrench, "1", "Mitigation"],
                      ] as const
                    ).map(([Icon, n, title]) => (
                      <div key={title}>
                        <Icon size={20} />
                        <span>
                          <b>{n}</b> {title}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <footer>
                  <span>
                    <Flame size={16} />
                    {wins} day streak
                  </span>
                  <span>New daily at 00:00 UTC</span>
                </footer>
              </div>
            </main>
          )}
        </>
      )}
      {help && (
        <Modal title="How to Play" close={() => setHelp(false)}>
          <Help />
        </Modal>
      )}
    </>
  );
}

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
type Props = { a: Attempt; c: Incident };
function Workspace({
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
          <button className="primary" onClick={() => setDiagnose(true)}>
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
function Results({
  a,
  c,
  wins,
  home,
  reset,
}: Props & {
  wins: number;
  home: (practice?: boolean) => void;
  reset: () => void;
}) {
  const [message, setMessage] = useState(""),
    [confirm, setConfirm] = useState(false);
  const r = a.result!,
    win = r.cause && r.fix;
  const text = share(
    a,
    ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
      ? ""
      : location.origin,
  );
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Copied to clipboard.");
    } catch {
      setMessage("Copy unavailable. Select the text above to copy manually.");
    }
  }
  return (
    <main className="results wrap">
      <div className="eyebrow">
        {label(a)} · {c.title}
      </div>
      <h1 className={win ? "good" : r.points ? "amber" : "bad"}>
        {win ? <ShieldCheck /> : <Siren />}
        {r.outcome}
      </h1>
      <div className="score card">
        <strong>
          {r.points}
          <small>/100</small>
        </strong>
        <div>
          Diagnosis +{r.cause ? 70 : 0} · Mitigation +{r.fix ? 20 : 0} ·
          Efficiency +{r.bonus}
          <br />
          <Budget used={a.opened.length} /> · {a.opened.length} spent
        </div>
      </div>
      <div className="report">
        <section>
          <h2>Incident report</h2>
          {[c.causes, c.fixes].map((options, i) => {
            const field = i ? "fix" : "cause",
              selected = options.find((o) => o[0] === a[field])!;
            return (
              <div key={field}>
                <h3 className={r[field] ? "good" : "amber"}>
                  {r[field] ? "✓" : "✗"} {i ? "Mitigation" : "Root cause"}
                </h3>
                <strong>{options.find((o) => o[0] === c[field])![1]}</strong>
                {!r[field] && (
                  <p>
                    Your choice — {selected[1]}. {selected[2]}
                  </p>
                )}
              </div>
            );
          })}
          <p>{c.explanation}</p>
          <h3>Follow-up</h3>
          <p>{c.follow}</p>
        </section>
        <aside>
          <div className="card">
            <h3>Share result</h3>
            <pre tabIndex={0}>{text}</pre>
            <button className="primary" onClick={copy}>
              <Copy size={17} />
              Copy result
            </button>
            <button
              onClick={() => {
                try {
                  downloadCard(a);
                } catch {
                  setMessage("Image unavailable. Copy the text above instead.");
                }
              }}
            >
              <Download size={17} />
              Save scorecard
            </button>
            <div role="status">{message}</div>
          </div>
          <p>{wins} day streak · New daily at 00:00 UTC</p>
          <button onClick={() => home(true)}>
            Practice incidents <ArrowRight size={16} />
          </button>
          {a.practice && (
            <button onClick={() => setConfirm(true)}>
              <RotateCcw size={16} />
              Replay
            </button>
          )}
        </aside>
      </div>
      {confirm && (
        <Modal title="Reset practice?" close={() => setConfirm(false)}>
          <p>
            You’ve seen the solution. This replaces your practice result and
            leaves daily history intact.
          </p>
          <button className="primary" onClick={reset}>
            Reset practice
          </button>
        </Modal>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
