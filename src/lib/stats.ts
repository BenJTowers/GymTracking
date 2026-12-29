export type Point = { date: string; value: number };
export type Sample = { date: string; timed: boolean; sets: { reps: number; load_kg: number }[] };

export function trend(sessions: Sample[], timedByDefault: boolean, bodyweight: boolean) {
  const latest = sessions.find((s) => s.sets.length);
  const timed = latest?.timed ?? timedByDefault;
  const unloaded = latest ? latest.sets.every((s) => Number(s.load_kg) === 0) : bodyweight;
  const metric = timed ? "seconds" : unloaded ? "reps" : "weight";
  const points: Point[] = [];
  for (const sample of sessions) {
    if (sample.timed !== timed) continue;
    const sets = sample.sets.filter(
      (s) => timed || (unloaded ? Number(s.load_kg) === 0 : Number(s.load_kg) > 0),
    );
    if (!sets.length) continue;
    const value = Math.max(
      ...sets.map((s) => (metric === "weight" ? s.load_kg * (1 + s.reps / 30) : s.reps)),
    );
    if (Number.isFinite(value)) points.push({ date: sample.date, value });
  }
  return {
    points: points.reverse(),
    metric,
    label: timed
      ? "Best duration"
      : unloaded
        ? "Best reps per set"
        : bodyweight
          ? "Estimated 1RM · added weight"
          : "Estimated 1RM",
  };
}
export type Credit = { muscle_group_name: string; set_credit: number; performed_at: string };
export function totals(rows: Credit[], week: string, month: string, day: (iso: string) => string) {
  const groups = new Map<string, { name: string; week: number; month: number }>();
  for (const row of rows) {
    const date = day(row.performed_at);
    if (date < week && date < month) continue;
    const name = row.muscle_group_name;
    const item = groups.get(name) ?? { name, week: 0, month: 0 };
    if (date >= week) item.week += Number(row.set_credit);
    if (date >= month) item.month += Number(row.set_credit);
    groups.set(name, item);
  }
  return [...groups.values()].sort(
    (a, b) => b.week - a.week || b.month - a.month || a.name.localeCompare(b.name),
  );
}
export async function collectPages<T>(load: (start: number, end: number) => Promise<T[]>, size = 500) {
  const rows: T[] = [];
  for (let start = 0; ; start += size) {
    const page = await load(start, start + size - 1);
    rows.push(...page);
    if (page.length < size) return rows;
  }
}
