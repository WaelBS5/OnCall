import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  CalendarDays,
  CircleHelp,
  Flame,
  Layers,
  Radio,
  Search,
  Target,
  Wrench,
} from "lucide-react";
import {
  daily,
  fresh,
  move,
  streak,
  utc,
  validate,
  type Attempt,
  type Move,
} from "./engine";
import { cases, type Incident } from "./incidents";
import { Modal, Severity } from "./shared";
import { Workspace } from "./Workspace";
import { Results } from "./Results";
import { load, save, temporary } from "./storage";
import Sky from "./Sky";
import "@fontsource-variable/inter/index.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./styles.css";

import { cue, soundEnabled, toggleSound } from "./sound";
validate(cases);
const startLabel = (a: Attempt | null) =>
  a?.result ? "View result" : a ? "Resume" : "Investigate";
function Help() {
  const [sound, setSound] = useState(soundEnabled);
  const [unavailable, setUnavailable] = useState(false);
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
      <h3>Keyboard controls</h3>
      <p>
        During investigation, press J for the journal or D to diagnose. Escape
        closes a dialog.
      </p>
      {unavailable ? (
        <p role="status">Audio isn’t available in this browser.</p>
      ) : (
        <button
          aria-pressed={sound}
          onClick={() => {
            try {
              setSound(toggleSound());
            } catch {
              setUnavailable(true);
            }
          }}
        >
          Sound cues: {sound ? "On" : "Off"}
        </button>
      )}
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
    if (next !== prev) {
      save(next);
      if (next.result)
        cue(
          next.result.cause && next.result.fix
            ? "resolved"
            : next.result.points
              ? "partial"
              : "unresolved",
        );
      else if (m[0] === "open") cue("open");
    }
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

createRoot(document.getElementById("root")!).render(<App />);
