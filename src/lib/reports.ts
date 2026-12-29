import { cache } from "react";
import { session, checked, catalog } from "./data";
import { dayKey, periods, duration, type Option } from "./session";
import { collectPages, trend, totals, type Credit } from "./stats";
import { movement } from "./training";

type Recent = {
  id: string;
  template_name_snapshot: string;
  started_at: string;
  completed_at: string;
  workout_exercises: { sets: { count: number }[] }[];
};
export type RecordRow = {
  id: string;
  name: string;
  date: string;
  duration: string;
  count: number;
  sets: number;
};
export async function records(
  limit: number,
  before?: string,
  search?: string,
  since?: string,
): Promise<RecordRow[]> {
  const { db, userId } = await session();
  let query = db
    .from("workouts")
    .select("id,template_name_snapshot,started_at,completed_at,workout_exercises(sets(count))")
    .eq("user_id", userId)
    .eq("status", "completed")
    .eq("workout_exercises.sets.set_type", "working")
    .order("completed_at", { ascending: false })
    .order("id", { ascending: false });
  if (before) query = query.lt("completed_at", before);
  if (search) query = query.ilike("template_name_snapshot", "%" + search.replace(/[%_]/g, "") + "%");
  if (since) query = query.gte("completed_at", since);
  const rows = checked(await query.limit(limit)) ?? [];
  return (rows as unknown as Recent[]).map((row) => {
    const counts = row.workout_exercises.map((e) => e.sets[0]?.count ?? 0);
    return {
      id: row.id,
      name: row.template_name_snapshot ?? "Workout",
      duration: duration(row.started_at, row.completed_at),
      date: row.completed_at,
      count: counts.filter(Boolean).length,
      sets: counts.reduce((a, b) => a + b, 0),
    };
  });
}

export const featured = cache(async () => {
  const { db, userId } = await session();
  const [options, profile] = await Promise.all([
    catalog(),
    db.from("profiles").select("featured_exercise_id").eq("id", userId).single(),
  ]);
  const id = checked(profile)?.featured_exercise_id;
  const exercise: Option | undefined =
    options.find((e) => e.id === id) ?? options.find((e) => e.name === "Bench Press") ?? options[0];
  const data = exercise
    ? checked(
        await db
          .from("workouts")
          .select("completed_at,workout_exercises!inner(target_text,sets!inner(reps,load_kg))")
          .eq("user_id", userId)
          .eq("status", "completed")
          .eq("workout_exercises.exercise_id", exercise.id)
          .eq("workout_exercises.sets.set_type", "working")
          .order("completed_at", { ascending: false })
          .limit(40),
      )
    : [];
  const mode = movement(exercise?.name ?? "");
  const samples = (data ?? []).map((row) => {
    const item = row.workout_exercises[0];
    return {
      date: row.completed_at,
      timed: movement(exercise.name, item.target_text).timed,
      sets: item.sets,
    };
  });
  return { exercise, ...trend(samples, mode.timed, mode.bodyweight) };
});

export async function weekly() {
  const { db, userId, zone } = await session();
  const dates = periods(new Date().toISOString(), zone);
  const list = await collectPages(
    async (start, end) =>
      checked(
        await db
          .from("workouts")
          .select("started_at,completed_at,workout_exercises(sets(count))")
          .eq("user_id", userId)
          .eq("status", "completed")
          .gte("completed_at", dates.since)
          .eq("workout_exercises.sets.set_type", "working")
          .order("id")
          .range(start, end),
      ) ?? [],
  );
  const workouts = list.filter((w) => dayKey(w.completed_at, zone) >= dates.week);
  return {
    sessions: workouts.length,
    sets: workouts.reduce(
      (n, w) => n + w.workout_exercises.reduce((v, e) => v + Number(e.sets[0]?.count ?? 0), 0),
      0,
    ),
    minutes: Math.round(
      workouts.reduce((n, w) => n + Date.parse(w.completed_at) - Date.parse(w.started_at), 0) / 60000,
    ),
  };
}
export async function muscles() {
  const { db, userId, zone } = await session();
  const dates = periods(new Date().toISOString(), zone);
  const rows = await collectPages<Credit>(
    async (start, end) =>
      checked(
        await db
          .from("muscle_set_credits")
          .select("performed_at,set_credit,muscle_group_name")
          .eq("user_id", userId)
          .eq("workout_status", "completed")
          .gte("performed_at", dates.since)
          .order("set_id")
          .order("muscle_group_id")
          .range(start, end),
      ) ?? [],
  );
  return totals(rows, dates.week, dates.month, (d) => dayKey(d, zone));
}
export async function bodyTrend() {
  const { db, userId } = await session();
  return (
    checked(
      await db
        .from("bodyweight_entries")
        .select("weight_kg,recorded_at")
        .eq("user_id", userId)
        .order("recorded_at", { ascending: false })
        .limit(40),
    ) ?? []
  )
    .reverse()
    .map((s) => ({ date: s.recorded_at, value: s.weight_kg }));
}
