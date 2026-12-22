import { daily, datesThrough, streak, type Attempt } from "./engine.ts";
export function stats(today: string, load: (day: string) => Attempt | null) {
  const dates = datesThrough(today);
  const groups = new Map<string, { played: number; wins: number }>();
  let played = 0,
    wins = 0,
    points = 0,
    spent = 0,
    longest = 0,
    run = 0;
  const history = dates.map((date) => {
    const a = load(date);
    const c = daily(date).incident;
    if (!a?.result || a.practice || a.date !== date || a.id !== c.id) {
      run = 0;
      return { date, state: "Unplayed" };
    }
    const resolved = a.result.cause && a.result.fix;
    run = resolved ? run + 1 : 0;
    longest = Math.max(longest, run);
    played++;
    wins += Number(resolved);
    points += a.result.points;
    spent += a.opened.length;
    const g = groups.get(c.discipline) ?? { played: 0, wins: 0 };
    g.played++;
    g.wins += Number(resolved);
    groups.set(c.discipline, g);
    return { date, state: a.result.outcome, score: a.result.points };
  });
  return {
    played,
    wins,
    points,
    spent,
    longest,
    current: streak(today, load),
    groups,
    history,
  };
}
