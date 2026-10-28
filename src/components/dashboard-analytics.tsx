import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatLb } from "@/lib/units";

type Workout = { id: string; completed_at: string };
type WorkoutExercise = { id: string; workout_id: string };
type LoggedSet = { workout_exercise_id: string; load_kg: number; reps: number };

export async function DashboardAnalytics({ userId }: { userId: string }) {
  const supabase = await createClient();
  const [{ data: benchPress }, { data: workouts }] = await Promise.all([
    supabase.from("exercises").select("id").eq("name", "Bench Press").maybeSingle(),
    supabase.from("workouts").select("id, completed_at").eq("user_id", userId).eq("status", "completed").order("completed_at"),
  ]);
  const completed = (workouts as Workout[] | null) ?? [];
  const workoutDate = new Map(completed.map((workout) => [workout.id, workout.completed_at]));
  let workoutExercises: WorkoutExercise[] = [];
  let sets: LoggedSet[] = [];
  if (benchPress && completed.length) {
    const { data } = await supabase
      .from("workout_exercises")
      .select("id, workout_id")
      .eq("exercise_id", benchPress.id)
      .in("workout_id", completed.map((workout) => workout.id));
    workoutExercises = (data as WorkoutExercise[] | null) ?? [];
    if (workoutExercises.length) {
      const { data: setData } = await supabase
        .from("sets")
        .select("workout_exercise_id, load_kg, reps")
        .in("workout_exercise_id", workoutExercises.map((exercise) => exercise.id))
        .eq("set_type", "working");
      sets = (setData as LoggedSet[] | null) ?? [];
    }
  }
  const workoutByExercise = new Map(workoutExercises.map((exercise) => [exercise.id, exercise.workout_id]));
  const valuesByDate = new Map<string, number>();
  sets.forEach((set) => {
    const date = workoutDate.get(workoutByExercise.get(set.workout_exercise_id) ?? "");
    if (!date) return;
    const e1rm = set.load_kg * (1 + set.reps / 30);
    valuesByDate.set(date, Math.max(valuesByDate.get(date) ?? 0, e1rm));
  });
  const points = [...valuesByDate.entries()].map(([date, value]) => ({ date, value }));
  const latest = points.at(-1);
  const width = 320;
  const height = 130;
  const padding = 18;
  const values = points.map((point) => point.value);
  const minimum = Math.min(...values, 0);
  const maximum = Math.max(...values, 1);
  const range = maximum - minimum || 1;
  const coordinates = points.map((point, index) => {
    const x = points.length === 1 ? width / 2 : padding + (index / (points.length - 1)) * (width - padding * 2);
    const y = height - padding - ((point.value - minimum) / range) * (height - padding * 2);
    return `${x},${y}`;
  }).join(" ");

  return <section className="mt-8"><div className="flex items-center justify-between gap-4"><h2 className="text-lg font-semibold">Bench Press</h2><Link className="text-sm font-medium text-lime-200" href="/analytics">Full analytics</Link></div><div className="mt-3 rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5"><p className="text-sm text-zinc-400">Best estimated 1RM</p>{latest ? <><p className="mt-1 text-3xl font-bold">{formatLb(latest.value)}</p><svg className="mt-4 h-auto w-full" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Bench Press estimated one-rep max progress"><line x1={padding} x2={width - padding} y1={height - padding} y2={height - padding} stroke="#3f3f46" strokeWidth="1" /><polyline fill="none" points={coordinates} stroke="#d9f99d" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />{coordinates.split(" ").map((coordinate) => { const [cx, cy] = coordinate.split(","); return <circle key={coordinate} cx={cx} cy={cy} fill="#d9f99d" r="3.5" />; })}</svg><div className="flex justify-between text-xs text-zinc-500"><span>{new Date(points[0].date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span><span>{new Date(latest.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></div></> : <p className="py-8 text-center text-sm text-zinc-500">Log Bench Press in a completed workout to see progress.</p>}</div></section>;
}
