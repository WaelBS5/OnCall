import { useState } from "react";
import { Award, ChevronLeft, ChevronRight } from "lucide-react";
import { load } from "./storage";
import { stats } from "./profile";
import { epoch } from "./engine";
export function Profile({
  date,
  play,
}: {
  date: string;
  play: (date: string) => void;
}) {
  const s = stats(date, (d) => load(d));
  const [offset, setOffset] = useState(0);
  const month = new Date(date);
  month.setUTCDate(1);
  month.setUTCMonth(month.getUTCMonth() - offset);
  const prefix = month.toISOString().slice(0, 7);
  const days = s.history.filter((x) => x.date.startsWith(prefix));
  const data = [
    ["Current streak", s.current],
    ["Best streak", s.longest],
    ["Completed", s.played],
    [
      "Resolution rate",
      s.played ? Math.round((s.wins / s.played) * 100) + "%" : "—",
    ],
    ["Avg. score", s.played ? (s.points / s.played).toFixed(1) : "—"],
    ["Avg. actions", s.played ? (s.spent / s.played).toFixed(1) : "—"],
  ];
  const recent = s.history.filter((d) => d.score !== undefined).slice(-7);
  const badges: [string, string, boolean][] = [
    ["First responder", "Resolve a daily", s.wins >= 1],
    ["On a roll", "Resolve three days running", s.longest >= 3],
    [
      "Generalist",
      "Resolve in three disciplines",
      [...s.groups.values()].filter((g) => g.wins).length >= 3,
    ],
    ["Regular", "Complete ten dailies", s.played >= 10],
  ];
  return (
    <main className="wrap results profile">
      <span className="eyebrow">Daily history · This browser</span>
      <h1>Operator profile</h1>
      <div className="statGrid">
        {data.map(([name, value]) => (
          <div className="card" key={name}>
            <small>{name}</small>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="columns">
        <section className="card">
          <div className="row">
            <button
              aria-label="Previous month"
              disabled={prefix <= epoch.slice(0, 7)}
              onClick={() => setOffset(offset + 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <h2 className="sectionTitle">
              {month.toLocaleDateString("en", {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              })}
            </h2>
            <button
              aria-label="Next month"
              disabled={!offset}
              onClick={() => setOffset(offset - 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="calendar">
            {"SMTWTFS".split("").map((d, i) => (
              <small key={i}>{d}</small>
            ))}
            {days.map(({ date: d, state }, i) => (
              <button
                key={d}
                title={state}
                aria-label={Number(d.slice(8)) + ", " + d + " " + state}
                style={
                  !i ? { gridColumn: new Date(d).getUTCDay() + 1 } : undefined
                }
                className={
                  state === "Resolved"
                    ? "good"
                    : state === "Unplayed"
                      ? ""
                      : "amber"
                }
                onClick={() => play(d)}
              >
                {Number(d.slice(-2))}
                {state !== "Unplayed" && (
                  <span aria-hidden>{state === "Resolved" ? "✓" : "·"}</span>
                )}
              </button>
            ))}
          </div>
          <p>
            ✓ Resolved · Other results have a dot. Select a past date to replay
            in the archive.
          </p>
        </section>
        <section className="card">
          <h2>Disciplines</h2>
          <p>Resolved / completed</p>
          {!s.played && <p>Complete a daily incident to see your breakdown.</p>}
          {[...s.groups].map(([name, g]) => (
            <div key={name}>
              <div className="row">
                {name}
                <small>
                  {g.wins}/{g.played}
                </small>
              </div>
              <progress
                aria-label={name + " resolved"}
                value={g.wins}
                max={g.played}
              />
            </div>
          ))}
        </section>
      </div>
      {recent.length > 0 && (
        <section className="card recent">
          <h2 className="sectionTitle">Recent scores</h2>
          <p>
            Last {recent.length} completed{" "}
            {recent.length === 1 ? "daily" : "dailies"} · out of 100
          </p>
          <div>
            {recent.map((d) => (
              <div key={d.date} title={d.date + " · " + d.state}>
                <b>{d.score}</b>
                <i
                  className={d.state === "Resolved" ? "good" : "amber"}
                  style={{ height: Math.max(2, d.score!) }}
                />
                <small>{d.date.slice(5)}</small>
              </div>
            ))}
          </div>
        </section>
      )}
      <h2>Milestones</h2>
      <div className="columns">
        {badges.map(([title, desc, won]) => (
          <section className="card" key={title}>
            <h3 className={won ? "good" : ""}>
              <Award size={18} />
              {title} {won ? "✓" : ""}
            </h3>
            <p>{desc}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
