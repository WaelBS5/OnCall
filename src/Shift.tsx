import { Pager } from "./Hardware";
import { downloadShift } from "./scorecard";
import { useEffect, useState } from "react";
import { ArrowRight, Radio } from "lucide-react";
import {
  budget,
  newShift,
  restoreShift,
  updateShift,
  remaining,
  finished,
  total,
  type Shift as Run,
} from "./shift";
import { readExtra, writeExtra } from "./storage";
import { lookup } from "./incidents";
import { Results } from "./Results";
import { Workspace } from "./Workspace";
import { cue } from "./sound";
import { Modal } from "./shared";
const slot = "oncall.shift.v1";
export function Shift({
  date,
  help,
  exit,
}: {
  date: string;
  help: () => void;
  exit: () => void;
}) {
  const [exportError, setError] = useState(false);
  const read = () => restoreShift(readExtra(slot), date);
  const [run, set] = useState(read),
    [index, select] = useState(-1),
    [confirm, ask] = useState(false);
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === slot) {
        set(restoreShift(e.newValue, date));
        select(-1);
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [date]);
  function save(next: Run) {
    set(next);
    writeExtra(slot, next);
  }
  function begin() {
    setError(false);
    save(newShift(date, run?.best));
    ask(false);
  }
  function back() {
    select(-1);
    window.scrollTo(0, 0);
  }
  const a = run?.attempts[index];
  if (run && a) {
    const c = lookup(a.id);
    return a.result ? (
      <Results a={a} c={c} shift wins={0} reset={back} home={back} />
    ) : (
      <Workspace
        key={a.id}
        a={a}
        c={c}
        shared={remaining(run)}
        help={help}
        back={back}
        dispatch={(m) => {
          const state = read() ?? run;
          if (state.attempts[index].id !== a.id) {
            back();
            set(state);
            return;
          }
          const next = updateShift(state, index, m);
          save(next);
          if (m[0] === "open" && next !== state) cue("open");
          if (m[0] === "submit") {
            window.scrollTo(0, 0);
            if (finished(next)) back();
          }
        }}
      />
    );
  }
  const done = run && finished(run);
  return (
    <main className={run ? "wrap results shift" : "wrap results callout"}>
      <Pager />
      <span className="eyebrow">
        <Radio size={18} />
        OnCall Shift
      </span>
      <h1>{done ? "End of shift" : "Three incidents. One budget."}</h1>
      {run ? (
        <p>
          {done
            ? "Review each incident below. Start a new shift to beat your best."
            : "Switch cases freely. Each query draws from the same pool."}
        </p>
      ) : (
        <p>
          Spend ten credits across three cases from training and the archive.
          Use up to six per case. Switch freely, cite your evidence and submit
          each response once. Daily streaks are unaffected.
        </p>
      )}
      {run ? (
        <>
          <div className="statGrid">
            {[
              ["Credits left", remaining(run) + "/" + budget],
              ["Total", total(run) + "/300"],
              ["Personal best", run.best ?? "—"],
            ].map(([label, value]) => (
              <div key={label} className="card">
                <small>{label}</small>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          {run.attempts.map((attempt, i) => {
            const c = lookup(attempt.id);
            return (
              <article className="card incident" key={c.id}>
                <div>
                  <small>
                    0{i + 1} · {c.level} · {attempt.opened.length} spent
                  </small>
                  <h2>{c.title}</h2>
                  <p>
                    {attempt.result
                      ? attempt.result.outcome +
                        " · " +
                        attempt.result.points +
                        "/100"
                      : c.brief}
                  </p>
                </div>
                <button
                  onClick={() => {
                    select(i);
                    window.scrollTo(0, 0);
                  }}
                >
                  {attempt.result
                    ? "Review"
                    : attempt.opened.length
                      ? "Resume"
                      : "Investigate"}
                  <ArrowRight size={16} />
                </button>
              </article>
            );
          })}
          {done && (
            <>
              <button
                className="primary"
                onClick={() => {
                  try {
                    downloadShift(run.attempts);
                  } catch {
                    setError(true);
                  }
                }}
              >
                Save shift scorecard
              </button>
              {exportError && (
                <p role="status">Image export unavailable in this browser.</p>
              )}
            </>
          )}
          <button onClick={() => (done ? begin() : ask(true))}>
            {done ? "New shift" : "Restart shift"}
          </button>
        </>
      ) : (
        <button className="primary" onClick={begin}>
          Start shift <ArrowRight />
        </button>
      )}
      <button className="plain return" onClick={exit}>
        Back to daily
      </button>
      {confirm && (
        <Modal title="Restart shift?" close={() => ask(false)}>
          <p>Unfinished cases will be replaced. Your personal best is kept.</p>
          <button onClick={begin}>Confirm restart</button>
        </Modal>
      )}
    </main>
  );
}
