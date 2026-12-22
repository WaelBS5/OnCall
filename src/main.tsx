import { lazy, Suspense, useState, useEffect } from "react";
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
  datesThrough,
  fresh,
  move,
  streak,
  utc,
  validate,
  type Attempt,
  type Move,
} from "./engine";
import {
  library,
  packs,
  practiceCases,
  cases,
  type Incident,
} from "./incidents";
import { Modal, Severity } from "./shared";

import { load, save, temporary } from "./storage";
import Sky from "./Sky";

import "./styles.css";

import { cue, soundEnabled, toggleSound } from "./sound";

import { published } from "./engine";
if (import.meta.env.DEV) validate(library);
const screens = {
  Workspace: () => import("./Workspace"),
  Results: () => import("./Results"),
  Timed: () => import("./Timed"),
  Shift: () => import("./Shift"),
  Profile: () => import("./Profile"),
  Tutorial: () => import("./Tutorial"),
};
const Workspace = lazy(() =>
  screens.Workspace().then((m) => ({ default: m.Workspace })),
);
const Results = lazy(() =>
  screens.Results().then((m) => ({ default: m.Results })),
);
const Timed = lazy(() => screens.Timed().then((m) => ({ default: m.Timed })));
const Shift = lazy(() => screens.Shift().then((m) => ({ default: m.Shift })));
const Profile = lazy(() =>
  screens.Profile().then((m) => ({ default: m.Profile })),
);
const Tutorial = lazy(() =>
  screens.Tutorial().then((m) => ({ default: m.Tutorial })),
);
// Warm secondary screens after first paint so an active session can continue offline.
window.addEventListener("load", () =>
  setTimeout(
    () => Promise.allSettled(Object.values(screens).map((load) => load())),
    500,
  ),
);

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
        Earn 60 for the cause, 20 for the fix and 10 per relevant clue cited
        with the correct cause. Cite up to two. Pin clues to keep them handy.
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
  const [tutorial, setTutorial] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const url = new URL(location.href);
    if (!url.searchParams.has("challenge")) return;
    const challenge = published(url.searchParams.get("challenge"), date);
    url.searchParams.delete("challenge");
    history.replaceState(null, "", url);
    if (challenge)
      start(
        daily(challenge).incident,
        false,
        challenge === date ? undefined : challenge,
      );
    else setNotice("This challenge is unavailable. Try today’s incident.");
  }, []);
  const [pack, setPack] = useState("All");
  const [timed, setTimed] = useState(false);
  const [shift, setShift] = useState(false);
  const [profile, setProfile] = useState(false);
  const [archive, setArchive] = useState(false);
  const [, refresh] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setDate(utc()), 5000);
    function sync() {
      setAttempt((prev) =>
        prev
          ? load(
              prev.date,
              library.find((c) => c.id === prev.id),
              prev.practice,
              prev.archive,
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
  const c = library.find((x) => x.id === a?.id) || incident;
  const wins = streak(date, (d) => load(d));
  function home(p = false, history = false) {
    setTimed(false);
    setShift(false);
    setProfile(false);
    setNotice("");
    setPack("All");
    setArchive(history);
    setDate(utc());
    setPractice(p);
    setAttempt(null);
    window.scrollTo(0, 0);
  }
  function start(game: Incident, reset = false, historical?: string) {
    const current = utc();
    if (!reset && date !== current) {
      home(practice);
      return;
    }
    setTimed(false);
    setShift(false);
    setProfile(false);
    const training = !!historical || practice;
    setPractice(training);
    setArchive(!!historical);
    const saved = reset ? null : load(date, game, training, historical);
    const state = saved || {
      ...fresh(game, date, training),
      archive: historical,
    };
    if (!saved) save(state);
    setAttempt(state);
    window.scrollTo(0, 0);
  }
  function dispatch(m: Move) {
    if (!a) return;
    const prev = load(a.date, c, a.practice, a.archive) || a;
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
      {timed ? (
        <Timed exit={() => home(true)} help={() => setHelp(true)} />
      ) : shift ? (
        <Shift date={date} exit={() => home()} help={() => setHelp(true)} />
      ) : a && !a.result ? (
        <Workspace
          a={a}
          c={c}
          dispatch={dispatch}
          back={() => home(a.practice, !!a.archive)}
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
                <button
                  aria-pressed={!practice && !profile}
                  onClick={() => home()}
                >
                  Daily
                </button>
                <button
                  aria-pressed={practice && !archive}
                  onClick={() => home(true)}
                >
                  Practice
                </button>
                <button aria-pressed={archive} onClick={() => home(true, true)}>
                  Archive
                </button>
                <button
                  aria-pressed={profile}
                  onClick={() => {
                    home();
                    setProfile(true);
                  }}
                >
                  Profile
                </button>
                <button
                  onClick={() => {
                    home();
                    setShift(true);
                  }}
                >
                  Shift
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
              reset={() => start(c, true, a.archive)}
            />
          ) : profile ? (
            <Profile
              date={date}
              play={(d) =>
                start(daily(d).incident, false, d === date ? undefined : d)
              }
            />
          ) : archive ? (
            <main className="wrap results">
              <h1>Incident archive</h1>
              <p>
                Replay published incidents without changing your daily record.
              </p>
              {datesThrough(date).length <= 1 && (
                <p>
                  The first case unlocks here after day #001 ends at midnight
                  UTC.
                </p>
              )}
              {datesThrough(date)
                .slice(0, -1)
                .reverse()
                .map((d) => {
                  const { incident: g, number: n } = daily(d);
                  return (
                    <article className="card incident" key={d}>
                      <div>
                        <small>
                          #{n} · {d} · {g.level}
                        </small>
                        <h2>{g.title}</h2>
                        <p>{g.discipline}</p>
                      </div>
                      <button onClick={() => start(g, false, d)}>
                        {startLabel(load(date, g, true, d))}
                      </button>
                    </article>
                  );
                })}
            </main>
          ) : (
            <main>
              {notice && (
                <p role="status" className="wrap">
                  {notice}
                </p>
              )}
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
                      : "A daily deduction game. Inspect six clues, find the root cause and choose a fix."}
                  </p>
                  {!practice && (
                    <button
                      className="plain tutorial"
                      onClick={() => setTutorial(true)}
                    >
                      Play a quick tutorial <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              </section>
              {practice && (
                <div className="wrap packs">
                  <div className="flex">
                    {["All", ...Object.keys(packs)].map((name) => (
                      <button
                        key={name}
                        onClick={() => setPack(name)}
                        aria-pressed={name === pack}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                  <button
                    className="amber"
                    onClick={() => {
                      setTimed(true);
                      window.scrollTo(0, 0);
                    }}
                  >
                    10-minute drill
                  </button>
                </div>
              )}
              <div className={"wrap landing" + (practice ? " archive" : "")}>
                {(practice
                  ? practiceCases.filter(
                      (game) => pack === "All" || packs[pack].includes(game.id),
                    )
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
                        <small className="amber">
                          {game.level} · {game.discipline}
                        </small>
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
      {tutorial && <Tutorial close={() => setTutorial(false)} />}
      {help && (
        <Modal title="How to Play" close={() => setHelp(false)}>
          <Help />
        </Modal>
      )}
    </>
  );
}

const Editor =
  import.meta.env.DEV && new URLSearchParams(location.search).has("editor")
    ? lazy(() => import("./Editor"))
    : null;
createRoot(document.getElementById("root")!).render(
  <Suspense fallback={<p role="status">Opening console…</p>}>
    {Editor ? <Editor /> : <App />}
  </Suspense>,
);
