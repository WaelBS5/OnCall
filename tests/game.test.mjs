import { test } from "node:test";
import assert from "node:assert/strict";
import { cases } from "../src/incidents.ts";
import {
  fresh,
  move,
  decode,
  validate,
  daily,
  streak,
  share,
  utc,
} from "../src/engine.ts";

const today = "2026-12-22";
const c = cases[0];
function complete(a, game = c, cause = game.cause, fix = game.fix) {
  return move(game, move(game, move(game, a, ["cause", cause]), ["fix", fix]), [
    "submit",
  ]);
}
test("content integrity and rejection of broken references", () => {
  validate(cases);
  for (const edit of [
    (g) => g.queries.pop(),
    (g) => g.queries.push(g.queries[0]),
    (g) => (g.causes[2][0] = g.causes[0][0]),
    (g) => (g.cause = "unknown"),
    (g) => (g.fix = "unknown"),
    (g) => g.edges.push([0, 8]),
    (g) => g.nodes.pop(),
    (g) => (g.edges[0] = [1, 0]),
    (g) => (g.queries[0][3] = ""),
    (g) => (g.queries[1][0] = g.queries[0][0]),
    (g) => (g.fixes[1][1] = g.fixes[0][1]),
    (g) => g.metrics.pop(),
  ]) {
    const bad = structuredClone(c);
    edit(bad);
    assert.throws(() => validate([bad]));
  }
  assert.throws(() => validate([c, c]));
});
test("only unique known reveals spend a credit and six is final", () => {
  for (const game of cases) {
    let a = fresh(game, today);
    assert.equal(a.opened.length, 0);
    assert.equal(move(game, a, ["open", "unknown"]), a);
    for (const [i, [id]] of game.queries.entries()) {
      a = move(game, a, ["open", id]);
      assert.equal(a.opened.length, Math.min(i + 1, 6));
      assert.equal(move(game, a, ["open", id]), a);
    }
    assert.equal(complete(a, game).result.points, 80);
  }
});
test("requires both valid options, allows revisions and freezes completed games", () => {
  const a = fresh(c, today);
  assert.equal(move(c, a, ["submit"]), a);
  assert.equal(move(c, a, ["fix", "bogus"]), a);
  const partial = move(c, a, ["cause", "redis"]);
  assert.equal(move(c, partial, ["submit"]), partial);
  const done = complete(partial);
  assert.equal(done.result.points, 80);
  for (const action of [
    ["submit"],
    ["cause", "tls"],
    ["fix", "restart"],
    ["open", "routes"],
  ])
    assert.equal(move(c, done, action), done);
});
test("all outcomes and efficiency rounding across every budget", () => {
  let a = { ...fresh(c, today), version: 1 };
  for (const [used, bonus] of [10, 8, 6, 5, 3, 1, 0].entries()) {
    for (const [cause, fix, outcome, points] of [
      ["pool", "restore", "Resolved", 90 + bonus],
      ["pool", "flush", "Root cause found", 70 + bonus],
      ["tls", "restore", "Mitigation only", 20],
      ["redis", "flush", "Incident unresolved", 0],
    ]) {
      const done = complete(a, c, cause, fix);
      assert.equal(done.result.outcome, outcome);
      assert.equal(done.result.points, points);
    }
    a = move(c, a, ["open", c.queries[used][0]]);
  }
});
test("share includes only progress, score and optional origin", () => {
  const a = complete({
    ...fresh(c, today),
    version: 1,
    opened: ["routes", "db", "pool"],
  });
  assert.equal(
    share(a),
    "OnCall · Daily #001\nRESOLVED — 95/100\nInvestigation: 3/6\nDiagnosis ✓ | Mitigation ✓\nCan you beat my score?",
  );
  assert.ok(share(a, "https://example.org").endsWith("\nhttps://example.org"));
});
test("UTC epoch, wraparound and pre-epoch selection", () => {
  assert.equal(utc(Date.parse("2026-12-22T01:30:00+02:00")), "2026-12-21");
  assert.equal(daily("2026-12-21").incident, cases[6]);
  assert.deepEqual(daily(today), { incident: c, number: "001" });
  assert.equal(daily("2026-12-23").incident, cases[1]);
  assert.equal(
    daily(utc(Date.parse(today) + cases.length * 86400000)).incident,
    c,
  );
});
test("storage safely reconstructs only matching attempts and scores", () => {
  const a = fresh(c, today),
    done = complete(a);
  for (const valid of [a, done])
    assert.deepEqual(decode(JSON.stringify(valid), c, today), valid);
  for (const bad of [
    { version: 0 },
    { date: "bad" },
    { practice: true },
    { opened: ["db", "db"] },
    { opened: ["unknown"] },
    { fix: "bad" },
    { result: {} },
    { ...done, result: { ...done.result, points: 5 } },
  ]) {
    assert.equal(decode(JSON.stringify({ ...a, ...bad }), c, today), null);
  }
  assert.equal(decode("???", c, today), null);
  assert.equal(decode(JSON.stringify(done), c, "2026-12-23"), null);
});
test("streak counts each solved UTC date once and stops at gaps, losses and practice", () => {
  const dates = ["2026-12-22", "2026-12-23", "2026-12-24"];
  const entries = new Map();
  const count = () => streak(dates[2], (d) => entries.get(d));
  const win = (i, practice = false) =>
    entries.set(dates[i], complete(fresh(c, dates[i], practice)));
  win(0);
  assert.equal(count(), 0);
  win(1);
  assert.equal(count(), 2);
  entries.set(dates[2], fresh(c, dates[2]));
  assert.equal(count(), 2);
  win(2);
  win(2);
  assert.equal(count(), 3);
  win(1, true);
  assert.equal(count(), 1);
  entries.set(dates[2], complete(fresh(c, dates[2]), c, "tls"));
  assert.equal(count(), 0);
});
test("v1 completions remain final while ongoing investigations upgrade", () => {
  const old = complete({
    ...fresh(c, today),
    version: 1,
    opened: ["db", "errors", "pool"],
  });
  delete old.pins;
  delete old.cited;
  const loaded = decode(JSON.stringify(old), c, today);
  assert.equal(loaded.result.points, 95);
  assert.equal(loaded.version, 1);
  delete old.completed;
  delete old.result;
  const upgraded = decode(JSON.stringify(old), c, today);
  assert.equal(upgraded.version, 2);
  assert.deepEqual(upgraded.opened, old.opened);
});
test("v2 awards only relevant, revealed citations with a correct diagnosis", () => {
  let a = fresh(c, today);
  assert.equal(move(c, a, ["cite", "pool"]), a);
  for (const id of ["db", "errors", "pool"]) a = move(c, a, ["open", id]);
  a = move(c, a, ["pin", "pool"]);
  a = move(c, a, ["cite", "db"]);
  a = move(c, a, ["cite", "errors"]);
  assert.equal(move(c, a, ["cite", "pool"]), a);
  assert.equal(complete(a).result.points, 90);
  a = move(c, move(c, a, ["cite", "db"]), ["cite", "pool"]);
  assert.equal(complete(a).result.points, 100);
  assert.equal(complete(a, c, "tls").result.points, 20);
  assert.deepEqual(decode(JSON.stringify(a), c, today), a);
});
test("schedule preserves launch week and has thirty distinct dated cases", async () => {
  const { scheduleV2, datesThrough } = await import("../src/engine.ts");
  const { practiceCases, library } = await import("../src/incidents.ts");
  validate(library);
  assert.deepEqual(scheduleV2.slice(0, 7), [
    "phantom",
    "echo",
    "expiry",
    "drafts",
    "canary",
    "minutes",
    "shard",
  ]);
  assert.equal(new Set(scheduleV2).size, 30);
  assert.deepEqual(
    datesThrough("2027-01-20").map((d) => daily(d).incident.id),
    scheduleV2,
  );
  assert.ok(practiceCases.every((c) => !scheduleV2.includes(c.id)));
});
test("profile counts genuine daily results, breaks runs on gaps", async () => {
  const { stats } = await import("../src/profile.ts");
  const entries = new Map();
  for (const d of ["2026-12-22", "2026-12-23", "2026-12-25", "2026-12-26"]) {
    const game = daily(d).incident;
    entries.set(d, complete(fresh(game, d, d.endsWith("25")), game));
  }
  const s = stats("2026-12-26", (d) => entries.get(d));
  assert.deepEqual(
    [s.current, s.longest, s.played, s.wins, s.points, s.groups.size],
    [1, 2, 3, 3, 240, 3],
  );
});
test("shift enforces ten shared credits, distinct games, recovery and best", async () => {
  const { newShift, restoreShift, updateShift, remaining, finished, total } =
    await import("../src/shift.ts");
  const { lookup } = await import("../src/incidents.ts");
  let s = newShift(today);
  assert.equal(new Set(s.attempts.map((a) => a.id)).size, 3);
  for (let i = 0; i < 3; i++) {
    const a = s.attempts[i],
      g = lookup(a.id);
    for (const q of g.queries) s = updateShift(s, i, ["open", q[0]]);
    s = updateShift(s, i, ["cause", g.cause]);
    s = updateShift(s, i, ["fix", g.fix]);
    s = updateShift(s, i, ["submit"]);
    assert.deepEqual(restoreShift(JSON.stringify(s), today), s);
  }
  assert.equal(remaining(s), 0);
  assert.deepEqual(
    s.attempts.map((a) => a.opened.length),
    [6, 4, 0],
  );
  assert.ok(finished(s));
  assert.equal(total(s), 240);
  assert.equal(s.best, 240);
  assert.equal(restoreShift("broken", today), null);
});
test("all training packs are disjoint, playable and excluded from daily selection", async () => {
  const { practiceCases, packs } = await import("../src/incidents.ts");
  const ids = Object.values(packs).flat();
  assert.equal(ids.length, 9);
  assert.equal(new Set(ids).size, 9);
  for (const game of practiceCases) {
    assert.ok(ids.includes(game.id));
    let a = fresh(game, today, true);
    for (const id of game.key.slice(0, 2)) {
      a = move(game, a, ["open", id]);
      a = move(game, a, ["cite", id]);
    }
    assert.equal(complete(a, game).result.points, 100);
  }
});
