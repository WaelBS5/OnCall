import {
  daily,
  datesThrough,
  decode,
  fresh,
  move,
  type Attempt,
  type Move,
} from "./engine.ts";
import { lookup, practiceCases } from "./incidents.ts";
export const budget = 10;
export type Shift = {
  version: 1;
  date: string;
  attempts: Attempt[];
  best: number | null;
};
function pool(date: string) {
  const past = datesThrough(date)
    .slice(0, -1)
    .map((d) => daily(d).incident);
  return [...new Set([...practiceCases, ...past])].filter(
    (c) => c !== daily(date).incident,
  );
}
export function newShift(
  date: string,
  best: number | null = null,
  random = Math.random,
): Shift {
  const games = pool(date);
  return {
    version: 1,
    date,
    best,
    attempts: Array.from({ length: 3 }, () =>
      fresh(
        games.splice(Math.floor(random() * games.length), 1)[0],
        date,
        true,
      ),
    ),
  };
}
export const remaining = (s: Shift) =>
  budget - s.attempts.reduce((sum, a) => sum + a.opened.length, 0);
export const total = (s: Shift) =>
  s.attempts.reduce((sum, a) => sum + (a.result?.points ?? 0), 0);
export const finished = (s: Shift) => s.attempts.every((a) => a.result);
export function updateShift(s: Shift, i: number, m: Move) {
  const a = s.attempts[i];
  if (!a || (m[0] === "open" && remaining(s) <= 0)) return s;
  const next = move(lookup(a.id), a, m);
  if (next === a) return s;
  const updated = { ...s, attempts: s.attempts.with(i, next) };
  if (finished(updated)) updated.best = Math.max(s.best ?? 0, total(updated));
  return updated;
}
export function restoreShift(raw: string | null, date: string): Shift | null {
  try {
    const s = JSON.parse(raw || "null");
    if (
      !s ||
      s.version !== 1 ||
      typeof s.date !== "string" ||
      s.date > date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(s.date) ||
      !Number.isFinite(Date.parse(s.date)) ||
      !Array.isArray(s.attempts) ||
      s.attempts.length !== 3 ||
      !(
        s.best === null ||
        (Number.isInteger(s.best) && s.best >= 0 && s.best <= 300)
      )
    )
      return null;
    const allowed = pool(s.date);
    const attempts = s.attempts.map(
      (a: Attempt) =>
        a.version === 2 &&
        a.date === s.date &&
        allowed.includes(lookup(a.id)) &&
        decode(JSON.stringify(a), lookup(a.id), s.date, true),
    );
    if (
      !attempts.every(Boolean) ||
      new Set(attempts.map((a: Attempt) => a.id)).size !== 3
    )
      return null;
    const state = { ...s, attempts };
    return remaining(state) < 0 ? null : state;
  } catch {
    return null;
  }
}
