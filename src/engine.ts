import { cases, type Incident } from "./incidents.ts";
export const limit = 6;
const day = 86400000;
export const utc = (now = Date.now()) =>
  new Date(now).toISOString().slice(0, 10);
export function daily(date: string) {
  const i = (Date.parse(date) - Date.UTC(2026, 11, 22)) / day;
  return {
    incident: cases[((i % cases.length) + cases.length) % cases.length],
    number:
      i < 0
        ? "P" + Math.abs(i).toString().padStart(3, "0")
        : String(i + 1).padStart(3, "0"),
  };
}
export function validate(data: Incident[]) {
  const unique = (ids: string[]) =>
    ids.every((x) => !!x.trim()) && new Set(ids).size === ids.length;
  if (!data.length || !unique(data.map((c) => c.id)))
    throw Error("Invalid pool");
  for (const c of data) {
    const validOptions = (
      options: Incident["causes"],
      n: number,
      answer: string,
    ) =>
      options.length === n &&
      unique(options.map(([id]) => id)) &&
      unique(options.map(([, label]) => label)) &&
      options.every(([id, , reason]) => id === answer || reason.trim()) &&
      options.some(([id]) => id === answer);
    // The map supports a four-service chain and a fifth service off node 2.
    const expectedEdges =
      c.nodes.length === 4
        ? ["0-1", "1-2", "2-3"]
        : ["0-1", "1-2", "2-3", "2-4"];
    const edges = c.edges.map(([a, b]) => a + "-" + b).sort();
    if (
      c.queries.length !== 8 ||
      !unique(c.queries.map(([id]) => id)) ||
      !unique(c.queries.map((q) => q[3])) ||
      !c.queries.every((q) => q.every((value) => value.trim())) ||
      !validOptions(c.causes, 5, c.cause) ||
      !validOptions(c.fixes, 4, c.fix) ||
      !unique(c.nodes.map((n) => n[0])) ||
      ![4, 5].includes(c.nodes.length) ||
      edges.join() !== expectedEdges.join() ||
      c.metrics.length !== 3 ||
      ![c.brief, c.company, c.time, c.title, c.explanation, c.follow].every(
        (value) => value.trim(),
      )
    )
      throw Error("Invalid incident " + c.id);
  }
}
export type Attempt = {
  version: 1;
  date: string;
  practice: boolean;
  id: string;
  opened: string[];
  cause: string;
  fix: string;
  result?: ReturnType<typeof score>;
  completed?: string;
};
export function fresh(c: Incident, date: string, practice = false): Attempt {
  return {
    version: 1,
    date,
    practice,
    id: c.id,
    opened: [],
    cause: "",
    fix: "",
  };
}
export function score(c: Incident, a: Attempt) {
  const cause = c.cause === a.cause,
    fix = c.fix === a.fix;
  const bonus = cause
    ? Math.floor((10 * (limit - a.opened.length)) / limit)
    : 0;
  return {
    cause,
    fix,
    bonus,
    points: (cause ? 70 : 0) + (fix ? 20 : 0) + bonus,
    outcome: cause
      ? fix
        ? "Resolved"
        : "Root cause found"
      : fix
        ? "Mitigation only"
        : "Incident unresolved",
  };
}
export type Move = ["open" | "cause" | "fix", string] | ["submit"];
export function move(c: Incident, a: Attempt, [action, id]: Move): Attempt {
  if (a.result || a.id !== c.id) return a;
  const valid = (field: "cause" | "fix", key?: string) =>
    (field === "cause" ? c.causes : c.fixes).some((o) => o[0] === key);
  if (action === "submit")
    return valid("cause", a.cause) && valid("fix", a.fix)
      ? { ...a, result: score(c, a), completed: new Date().toISOString() }
      : a;
  if (action === "open")
    return id &&
      c.queries.some((q) => q[0] === id) &&
      !a.opened.includes(id) &&
      a.opened.length < limit
      ? { ...a, opened: [...a.opened, id] }
      : a;
  return valid(action, id) ? { ...a, [action]: id } : a;
}
export function decode(
  raw: string | null,
  c: Incident,
  date: string,
  practice = false,
): Attempt | null {
  try {
    const a = JSON.parse(raw || "null");
    if (
      !a ||
      a.version !== 1 ||
      a.practice !== practice ||
      a.id !== c.id ||
      (!practice && a.date !== date) ||
      utc(Date.parse(a.date)) !== a.date ||
      !Array.isArray(a.opened) ||
      a.opened.length > limit
    )
      return null;
    let safe = fresh(c, a.date, practice);
    for (const id of a.opened) safe = move(c, safe, ["open", id]);
    safe = move(c, move(c, safe, ["cause", a.cause]), ["fix", a.fix]);
    if (
      safe.opened.length !== a.opened.length ||
      safe.cause !== a.cause ||
      safe.fix !== a.fix
    )
      return null;
    if ("result" in a || "completed" in a) {
      const submitted = move(c, safe, ["submit"]);
      if (
        !submitted.result ||
        typeof a.completed !== "string" ||
        !Number.isFinite(Date.parse(a.completed)) ||
        JSON.stringify(a.result) !== JSON.stringify(submitted.result)
      )
        return null;
      return { ...submitted, completed: a.completed };
    }
    return safe;
  } catch {
    return null;
  }
}
export function streak(today: string, load: (date: string) => Attempt | null) {
  let count = 0;
  for (let i = 0; ; i++) {
    const date = utc(Date.parse(today) - i * day),
      a = load(date);
    if (a && !a.practice && a.date === date && a.result?.outcome === "Resolved")
      count++;
    else if (i || a?.result) return count;
  }
}
export function share(a: Attempt, origin = "") {
  const r = a.result!;
  return [
    "OnCall · " + (a.practice ? "Practice" : "Daily #" + daily(a.date).number),
    r.outcome.toUpperCase() + " — " + r.points + "/100",
    "Investigation: " + a.opened.length + "/6",
    "Diagnosis " +
      (r.cause ? "✓" : "✗") +
      " | Mitigation " +
      (r.fix ? "✓" : "✗"),
    "Can you beat my score?",
    origin,
  ]
    .filter(Boolean)
    .join("\n");
}
