import { decode, daily, type Attempt } from "./engine";
import type { Incident } from "./incidents";
export const key = (a: Pick<Attempt, "id" | "practice" | "date">) =>
  "oncall.v1." + (a.practice ? "practice." + a.id : "daily." + a.date);
const memory = new Map<string, string>();
export let temporary = false;
export function load(
  date: string,
  c: Incident = daily(date).incident,
  practice = false,
) {
  const k = key({ id: c.id, date, practice });
  let raw = memory.get(k) ?? null;
  try {
    if (!temporary) raw = localStorage.getItem(k);
  } catch {
    temporary = true;
  }
  if (raw) memory.set(k, raw);
  return decode(raw, c, date, practice);
}
export function save(a: Attempt) {
  const k = key(a),
    raw = JSON.stringify(a);
  memory.set(k, raw);
  try {
    localStorage.setItem(k, raw);
  } catch {
    temporary = true;
  }
}
