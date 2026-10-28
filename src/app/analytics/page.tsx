import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { setFeaturedExercise } from "./actions";

type Workout = { id: string; completed_at: string };
type WorkoutExercise = { id: string; workout_id: string; exercise_id: string };
type LoggedSet = { workout_exercise_id: string; load_kg: number; reps: number; set_type: string };
type Exercise = { id: string; name: string };
type MuscleCredit = { exercise_id: string; muscle_group_id: string; set_credit: number };
type MuscleGroup = { id: string; name: string };
type BodyweightEntry = { recorded_at: string; weight_kg: number };

function formatWeight(weightKg: number, unit: "kg" | "lb") {
  const value = unit === "lb" ? weightKg * 2.20462 : weightKg;
  return `${value.toFixed(1).replace(/\.0$/, "")} ${unit}`;
}

function LineChart({ points, unit }: { points: { date: string; value: number }[]; unit: "kg" | "lb" }) {
  if (!points.length) return <p className="py-8 text-center text-sm text-zinc-500">Not enough data yet.</p>;
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const width = 320;
  const height = 150;
  const padding = 18;
  const coordinates = points.map((point, index) => {
    const x = points.length === 1 ? width / 2 : padding + (index / (points.length - 1)) * (width - padding * 2);
    const y = height - padding - ((point.value - min) / range) * (height - padding * 2);
    return `${x},${y}`;
  }).join(" ");
  const latest = points.at(-1)!;
  return <>
    <div className="flex items-baseline justify-between"><p className="mt-2 text-3xl font-bold">{formatWeight(latest.value, unit)}</p><p className="text-xs text-zinc-500">Latest</p></div>
    <svg className="mt-4 h-auto w-full" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Progress chart">
      <line x1={padding} x2={width - padding} y1={height - padding} y2={height - padding} stroke="#3f3f46" strokeWidth="1" />
      <polyline fill="none" points={coordinates} stroke="#d9f99d" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
      {coordinates.split(" ").map((coordinate) => { const [cx, cy] = coordinate.split(","); return <circle key={coordinate} cx={cx} cy={cy} fill="#d9f99d" r="3.5" />; })}
    </svg>
    <div className="flex justify-between text-xs text-zinc-500"><span>{new Date(points[0].date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span><span>{new Date(latest.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></div>
  </>;
}

function MuscleList({ values }: { values: Map<string, number> }) {
  const rows = [...values.entries()].sort((a, b) => b[1] - a[1]);
  if (!rows.length) return <p className="mt-3 text-sm text-zinc-500">No completed working sets in this period.</p>;
  const highest = rows[0][1] || 1;
  return <div className="mt-4 space-y-3">{rows.map(([name, value]) => <div key={name}><div className="flex justify-between text-sm"><span className="text-zinc-300">{name}</span><span className="font-medium">{value % 1 ? value.toFixed(1) : value} <span className="text-zinc-500">sets</span></span></div><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-lime-200" style={{ width: `${(value / highest) * 100}%` }} /></div></div>)}</div>;
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [query, supabase] = await Promise.all([searchParams, createClient()]);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/analytics");

  const [{ data: profile }, { data: exercises }, { data: workouts }, { data: bodyweightEntries }] = await Promise.all([
    supabase.from("profiles").select("featured_exercise_id, preferred_weight_unit").eq("id", user.id).maybeSingle(),
    supabase.from("exercises").select("id, name").eq("is_archived", false).order("name"),
    supabase.from("workouts").select("id, completed_at").eq("user_id", user.id).eq("status", "completed").order("completed_at"),
    supabase.from("bodyweight_entries").select("recorded_at, weight_kg").eq("user_id", user.id).order("recorded_at"),
  ]);

  const unit = "lb" as const;
  const allExercises = (exercises as Exercise[] | null) ?? [];
  const defaultFeatured = allExercises.find((exercise) => exercise.name === "Bench Press")?.id ?? allExercises[0]?.id;
  const featuredExerciseId = profile?.featured_exercise_id ?? defaultFeatured;
  const completedWorkouts = (workouts as Workout[] | null) ?? [];
  const workoutIds = completedWorkouts.map((workout) => workout.id);
  const workoutDate = new Map(completedWorkouts.map((workout) => [workout.id, workout.completed_at]));

  let workoutExercises: WorkoutExercise[] = [];
  let workingSets: LoggedSet[] = [];
  if (workoutIds.length) {
    const { data: currentWorkoutExercises } = await supabase.from("workout_exercises").select("id, workout_id, exercise_id").in("workout_id", workoutIds);
    workoutExercises = (currentWorkoutExercises as WorkoutExercise[] | null) ?? [];
    if (workoutExercises.length) {
      const { data } = await supabase.from("sets").select("workout_exercise_id, load_kg, reps, set_type").in("workout_exercise_id", workoutExercises.map((exercise) => exercise.id)).eq("set_type", "working");
      workingSets = (data as LoggedSet[] | null) ?? [];
    }
  }

  const exerciseByWorkoutExercise = new Map(workoutExercises.map((exercise) => [exercise.id, exercise]));
  const featuredPointsByDate = new Map<string, number>();
  for (const set of workingSets) {
    const workoutExercise = exerciseByWorkoutExercise.get(set.workout_exercise_id);
    if (!workoutExercise || workoutExercise.exercise_id !== featuredExerciseId) continue;
    const date = workoutDate.get(workoutExercise.workout_id);
    if (!date) continue;
    const e1rm = set.load_kg * (1 + set.reps / 30);
    featuredPointsByDate.set(date, Math.max(featuredPointsByDate.get(date) ?? 0, e1rm));
  }
  const featuredPoints = [...featuredPointsByDate.entries()].map(([date, value]) => ({ date, value }));
  const featuredName = allExercises.find((exercise) => exercise.id === featuredExerciseId)?.name ?? "Featured lift";

  const usedExerciseIds = [...new Set(workoutExercises.map((exercise) => exercise.exercise_id))];
  let credits: MuscleCredit[] = [];
  let muscleGroups: MuscleGroup[] = [];
  if (usedExerciseIds.length) {
    const [{ data: creditData }, { data: groupData }] = await Promise.all([
      supabase.from("exercise_muscles").select("exercise_id, muscle_group_id, set_credit").in("exercise_id", usedExerciseIds),
      supabase.from("muscle_groups").select("id, name"),
    ]);
    credits = (creditData as MuscleCredit[] | null) ?? [];
    muscleGroups = (groupData as MuscleGroup[] | null) ?? [];
  }
  const creditsByExercise = new Map<string, MuscleCredit[]>();
  credits.forEach((credit) => creditsByExercise.set(credit.exercise_id, [...(creditsByExercise.get(credit.exercise_id) ?? []), credit]));
  const muscleName = new Map(muscleGroups.map((group) => [group.id, group.name]));
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setHours(0, 0, 0, 0);
  startOfWeek.setDate(startOfWeek.getDate() - ((startOfWeek.getDay() + 6) % 7));
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const countCredits = (from: Date) => {
    const totals = new Map<string, number>();
    workingSets.forEach((set) => {
      const workoutExercise = exerciseByWorkoutExercise.get(set.workout_exercise_id);
      const completedAt = workoutExercise ? workoutDate.get(workoutExercise.workout_id) : undefined;
      if (!workoutExercise || !completedAt || new Date(completedAt) < from) return;
      creditsByExercise.get(workoutExercise.exercise_id)?.forEach((credit) => {
        const name = muscleName.get(credit.muscle_group_id);
        if (name) totals.set(name, (totals.get(name) ?? 0) + Number(credit.set_credit));
      });
    });
    return totals;
  };
  const bodyweightPoints = ((bodyweightEntries as BodyweightEntry[] | null) ?? []).map((entry) => ({ date: entry.recorded_at, value: entry.weight_kg }));

  return <main className="mx-auto min-h-dvh w-full max-w-md px-5 py-8 pb-12">
    <Link className="text-sm font-medium text-lime-200" href="/dashboard">← Dashboard</Link>
    <h1 className="mt-6 text-3xl font-bold">Analytics</h1>
    <p className="mt-2 text-zinc-400">Completed workouts only.</p>
    {query.error && <p className="mt-5 rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">{query.error}</p>}
    <section className="mt-7 rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Featured lift</h2><form action={setFeaturedExercise}><select className="max-w-40 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs" name="exerciseId" defaultValue={featuredExerciseId}><option value="" disabled>Select</option>{allExercises.map((exercise) => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}</select><button className="ml-2 text-xs font-semibold text-lime-200" type="submit">Set</button></form></div><p className="mt-3 text-sm text-zinc-400">{featuredName} · best estimated 1RM</p><LineChart points={featuredPoints} unit={unit} /></section>
    <div className="mt-5 grid gap-5 sm:grid-cols-2"><section className="rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5"><h2 className="font-semibold">This week</h2><MuscleList values={countCredits(startOfWeek)} /></section><section className="rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5"><h2 className="font-semibold">This month</h2><MuscleList values={countCredits(startOfMonth)} /></section></div>
    <section className="mt-5 rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5"><h2 className="text-lg font-semibold">Bodyweight</h2><p className="mt-2 text-sm text-zinc-400">Trend over time</p><LineChart points={bodyweightPoints} unit={unit} /></section>
  </main>;
}
