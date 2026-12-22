import { useState } from "react";
import {
  ArrowRight,
  Copy,
  Download,
  RotateCcw,
  ShieldCheck,
  Siren,
} from "lucide-react";
import { share } from "./engine";
import { downloadCard } from "./scorecard";
import { Budget, label, Modal, type Props } from "./shared";
export function Results({
  a,
  c,
  editor,
  drill,
  shift,
  wins,
  home,
  reset,
}: Props & {
  editor?: boolean;
  drill?: string;
  shift?: boolean;
  wins: number;
  home: (practice?: boolean) => void;
  reset: () => void;
}) {
  const [message, setMessage] = useState(""),
    [confirm, setConfirm] = useState(false);
  const r = a.result!,
    win = r.cause && r.fix;
  const challenge = a.archive || (!a.practice ? a.date : null);
  const link = challenge
    ? location.origin + location.pathname + "?challenge=" + challenge
    : "";
  const text = share(
    a,
    ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
      ? ""
      : link || location.origin,
  );
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Copied to clipboard.");
    } catch {
      setMessage("Copy unavailable. Select the text above to copy manually.");
    }
  }
  return (
    <main className="results wrap">
      <div className="eyebrow">
        {editor
          ? "Draft"
          : drill
            ? "Drill · " + drill + " left"
            : shift
              ? "Shift"
              : label(a)}{" "}
        · {c.title}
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
          Diagnosis +{r.cause ? (a.version === 1 ? 70 : 60) : 0} · Mitigation +
          {r.fix ? 20 : 0} · {a.version === 1 ? "Efficiency" : "Evidence"} +
          {r.bonus} · v{a.version}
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
          <h3>How it unfolded</h3>
          <ol className="chain">
            {c.key.map((id) => {
              const [, cat, target, , content] = c.queries.find(
                (q) => q[0] === id,
              )!;
              return (
                <li key={id}>
                  <small>
                    {cat} · {target} ·{" "}
                    {a.cited.includes(id)
                      ? "Cited"
                      : a.opened.includes(id)
                        ? "Viewed"
                        : "Missed"}
                  </small>
                  <pre>{content}</pre>
                </li>
              );
            })}
          </ol>
          {a.cited
            .filter((id) => !c.key.includes(id))
            .map((id) => (
              <p key={id}>
                {c.queries.find((q) => q[0] === id)![3]} provided context but
                didn’t establish the failure mechanism.
              </p>
            ))}
          <p>{c.explanation}</p>
          <h3>Follow-up</h3>
          <p>{c.follow}</p>
        </section>
        <aside>
          {drill ? (
            <>
              <button className="primary" onClick={reset}>
                New drill
              </button>
              <button onClick={() => home()}>Back to practice</button>
            </>
          ) : shift ? (
            <button className="primary" onClick={() => home()}>
              {editor ? "Back to editor" : "Back to shift"}
            </button>
          ) : (
            <>
              <div className="card">
                <h3>Share result</h3>
                <pre tabIndex={0}>{text}</pre>
                <button className="primary" onClick={() => copy(text)}>
                  <Copy size={17} />
                  Copy result
                </button>
                <button
                  onClick={() => {
                    try {
                      downloadCard(a);
                    } catch {
                      setMessage(
                        "Image unavailable. Copy the text above instead.",
                      );
                    }
                  }}
                >
                  <Download size={17} />
                  Save scorecard
                </button>
                {link && (
                  <button onClick={() => copy(link)}>
                    Copy challenge link
                  </button>
                )}
                <div role="status">{message}</div>
                {message.startsWith("Copy unavailable") && link && (
                  <pre tabIndex={0}>{link}</pre>
                )}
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
            </>
          )}
        </aside>
      </div>
      {confirm && (
        <Modal title="Reset replay?" close={() => setConfirm(false)}>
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
