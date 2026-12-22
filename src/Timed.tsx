import { Pager } from "./Hardware";
import { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import { decode, fresh, move, utc, type Attempt } from "./engine";
import { lookup, practiceCases } from "./incidents";
import { readExtra, writeExtra } from "./storage";
import { Results } from "./Results";
import { Workspace } from "./Workspace";
const key = "oncall.drill.v1";
type Drill = { attempt: Attempt; deadline: number };
function read(): Drill | null {
  try {
    const raw = JSON.parse(readExtra(key) ?? "null");
    if (!raw || !Number.isSafeInteger(raw.deadline)) return null;
    const game = practiceCases.find((g) => g.id === raw.attempt?.id);
    if (!game) return null;
    const attempt = decode(JSON.stringify(raw.attempt), game, utc(), true);
    return attempt ? { attempt, deadline: raw.deadline } : null;
  } catch {
    return null;
  }
}
function display(ms: number) {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  return (
    String(Math.floor(s / 60)).padStart(2, "0") +
    ":" +
    String(s % 60).padStart(2, "0")
  );
}
export function Timed({ exit, help }: { exit: () => void; help: () => void }) {
  const [run, set] = useState(read);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 250);
    function sync(e: StorageEvent) {
      if (e.key === key) set(read());
    }
    window.addEventListener("storage", sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sync);
    };
  }, []);
  function save(value: Drill) {
    set(value);
    writeExtra(key, value);
  }
  function begin() {
    const games = practiceCases.filter((c) => c.id !== run?.attempt.id);
    const c = games[Math.floor(Math.random() * games.length)];
    tick(Date.now());
    save({ deadline: Date.now() + 600000, attempt: fresh(c, utc(), true) });
    window.scrollTo(0, 0);
  }
  if (run) {
    const a = run.attempt,
      c = lookup(a.id);
    if (a.result)
      return (
        <Results
          a={a}
          c={c}
          wins={0}
          home={exit}
          reset={begin}
          drill={display(run.deadline - Date.parse(a.completed!))}
        />
      );
    if (run.deadline > now)
      return (
        <Workspace
          a={a}
          c={c}
          clock={display(run.deadline - now)}
          back={exit}
          help={help}
          dispatch={(m) => {
            const current = read();
            if (!current || current.deadline !== run.deadline) {
              set(current);
              return;
            }
            if (Date.now() >= run.deadline) {
              tick(Date.now());
              return;
            }
            const attempt = move(c, current.attempt, m);
            save({ ...run, attempt });
            if (attempt.result) window.scrollTo(0, 0);
          }}
        />
      );
  }
  return (
    <main className="wrap results callout">
      <Pager />
      <div className="eyebrow">
        <Timer />
        Timed practice
      </div>
      <h1>{run ? "Time’s up" : "Ten minutes on call"}</h1>
      {run && (
        <p>
          {lookup(run.attempt.id).title} · {run.attempt.opened.length} clues
          used. No response was submitted. You can try the case without a timer
          in Practice.
        </p>
      )}
      <p>
        One random training case. Six credits. Submit before the ten-minute
        deadline. The clock keeps running if you leave or reload. Your daily
        record is safe.
      </p>
      <button className="primary" onClick={begin}>
        {run ? "Try another drill" : "Start timer"}
      </button>
      <button className="plain return" onClick={exit}>
        Back to practice
      </button>
    </main>
  );
}
