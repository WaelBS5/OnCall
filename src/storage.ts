import { decode, daily, type Attempt } from "./engine";
import type { Incident } from "./incidents";
export const key = (a: Pick<Attempt, "id" | "practice" | "date" | "archive">) =>
  "oncall.v1." +
  (a.archive
    ? "archive." + a.archive
    : a.practice
      ? "practice." + a.id
      : "daily." + a.date);
const memory = new Map<string, string>();
export let temporary = false;
export function load(
  date: string,
  c: Incident = daily(date).incident,
  practice = false,
  archive?: string,
) {
  const k = key({ id: c.id, date, practice, archive });
  let raw = memory.get(k) ?? null;
  try {
    if (!temporary) raw = localStorage.getItem(k);
  } catch {
    temporary = true;
  }
  if (raw) memory.set(k, raw);
  const value = decode(raw, c, date, practice);
  return value && archive ? { ...value, archive } : value;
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
export function readExtra(k: string) {
  try {
    if (!temporary) return localStorage.getItem(k);
  } catch {
    temporary = true;
  }
  return memory.get(k) ?? null;
}
export function writeExtra(k: string, state: unknown) {
  const raw = JSON.stringify(state);
  memory.set(k, raw);
  try {
    localStorage.setItem(k, raw);
  } catch {
    temporary = true;
  }
}
