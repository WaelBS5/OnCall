import { lookup, type Incident } from "./incidents.ts";
export const limit = 6;
export const day = 86400000;
export const utc = (now = Date.now()) =>
  new Date(now).toISOString().slice(0, 10);
export const epoch = "2026-12-22";
export const scheduleV1 =
  "phantom echo expiry drafts canary minutes shard".split(" ");
export const scheduleV2 = [
  ...scheduleV1,
  ..."index lock ports dns mtu probe taint claims skew vary poison vectors loop tokens join midnight roll leader burst ttl oom fanout batch".split(
    " ",
  ),
];
export function datesThrough(today: string) {
  const count = Math.floor((Date.parse(today) - Date.parse(epoch)) / day) + 1;
  return Array.from({ length: Math.max(0, count) }, (_, i) =>
    utc(Date.parse(epoch) + i * day),
  );
}
export function daily(date: string) {
  const i = (Date.parse(date) - Date.UTC(2026, 11, 22)) / day;
  const cycle = i < 7 ? scheduleV1 : scheduleV2;
  return {
    incident: lookup(cycle[((i % cycle.length) + cycle.length) % cycle.length]),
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
      !["Junior", "Mid-level", "Senior", "Staff"].includes(c.level) ||
      !c.discipline.trim() ||
      ![1, 2].includes(c.severity) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(c.time) ||
      !c.nodes.every(
        ([name, status]) =>
          name.trim() && ["Healthy", "Degraded", "Busy"].includes(status),
      ) ||
      !c.metrics.every(([name, value]) => name.trim() && value.trim()) ||
      !c.queries.every(
        (q) =>
          q.length === 5 &&
          ["Logs", "Metrics", "Traces", "Deployments"].includes(q[1]),
      ) ||
      ![...c.causes, ...c.fixes].every(
        (o) => o.length === 3 && typeof o[2] === "string",
      ) ||
      c.key.length < 2 ||
      !unique(c.key) ||
      !c.key.every((id) => c.queries.some((q) => q[0] === id)) ||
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
  version: 1 | 2;
  pins: string[];
  cited: string[];
  date: string;
  practice: boolean;
  archive?: string;
  id: string;
  opened: string[];
  cause: string;
  fix: string;
  result?: ReturnType<typeof score>;
  completed?: string;
};
export function fresh(c: Incident, date: string, practice = false): Attempt {
  return {
    version: 2,
    pins: [],
    cited: [],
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
  const legacy = a.version === 1;
  const bonus = !cause
    ? 0
    : legacy
      ? Math.floor((10 * (limit - a.opened.length)) / limit)
      : 10 * a.cited.filter((id) => c.key.includes(id)).length;
  return {
    cause,
    fix,
    bonus,
    points: (cause ? (legacy ? 70 : 60) : 0) + (fix ? 20 : 0) + bonus,
    outcome: cause
      ? fix
        ? "Resolved"
        : "Root cause found"
      : fix
        ? "Mitigation only"
        : "Incident unresolved",
  };
}
export type Move =
  ["pin" | "cite" | "open" | "cause" | "fix", string] | ["submit"];
export function move(c: Incident, a: Attempt, [action, id]: Move): Attempt {
  if (a.result || a.id !== c.id) return a;
  const valid = (field: "cause" | "fix", key?: string) =>
    (field === "cause" ? c.causes : c.fixes).some((o) => o[0] === key);
  if (action === "submit")
    return valid("cause", a.cause) && valid("fix", a.fix)
      ? { ...a, result: score(c, a), completed: new Date().toISOString() }
      : a;
  if (action === "pin" || action === "cite") {
    if (!id || !a.opened.includes(id)) return a;
    const field = action === "pin" ? "pins" : "cited";
    const list = a[field];
    if (action === "cite" && list.length >= 2 && !list.includes(id)) return a;
    return {
      ...a,
      [field]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    };
  }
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
      ![1, 2].includes(a.version) ||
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
    if (a.version === 2) {
      for (const field of ["pins", "cited"] as const) {
        const ids = a[field];
        if (
          !Array.isArray(ids) ||
          new Set(ids).size !== ids.length ||
          !ids.every((id) => safe.opened.includes(id))
        )
          return null;
        safe[field] = ids;
      }
      if (safe.cited.length > 2) return null;
    }
    if ("result" in a || "completed" in a) {
      const submitted = move(c, { ...safe, version: a.version }, ["submit"]);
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
    "OnCall · " +
      (a.archive
        ? "Archive #" + daily(a.archive).number
        : a.practice
          ? "Practice"
          : "Daily #" + daily(a.date).number),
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

export function published(value: string | null, today: string) {
  return value &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= epoch &&
    value <= today &&
    Number.isFinite(Date.parse(value)) &&
    utc(Date.parse(value)) === value
    ? value
    : null;
}
