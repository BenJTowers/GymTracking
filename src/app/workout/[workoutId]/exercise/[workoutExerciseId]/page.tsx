import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatLb, poundsForInput } from "@/lib/units";
import { logSet } from "./actions";

type LoggedSet = { id: string; set_number: number; load_kg: number; reps: number; rir: number | null; set_type: string };
type WorkoutExercise = {
  id: string;
  workout_id: string;
  exercise_id: string;
  target_sets: number | null;
  target_reps_min: number | null;
  target_reps_max: number | null;
  target_text: string | null;
  exercises: { name: string }[];
};

function targetLabel(exercise: WorkoutExercise) {
  if (exercise.target_text) return exercise.target_text;
  if (!exercise.target_sets) return "No set target";
  const reps = exercise.target_reps_min && exercise.target_reps_max
    ? `${exercise.target_reps_min}–${exercise.target_reps_max}`
    : "reps";
  return `${exercise.target_sets} × ${reps}`;
}

function SetList({ sets, emptyText }: { sets: LoggedSet[]; emptyText: string }) {
  if (!sets.length) return <p className="mt-2 text-sm text-zinc-500">{emptyText}</p>;
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-zinc-800">
      <div className="grid grid-cols-[0.7fr_1.2fr_0.8fr_0.8fr] gap-2 bg-zinc-900 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
        <span>Set</span><span>Weight</span><span>Reps</span><span>RIR</span>
      </div>
      <ol className="divide-y divide-zinc-800">
        {sets.map((set) => (
          <li key={set.id} className="grid grid-cols-[0.7fr_1.2fr_0.8fr_0.8fr] gap-2 px-3 py-3 text-sm">
            <span className="font-medium text-zinc-400">{set.set_number}</span>
            <span className="font-semibold text-zinc-100">{formatLb(set.load_kg)}</span>
            <span className="text-zinc-200">{set.reps}</span>
            <span className="text-zinc-200">{set.rir ?? "—"}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default async function ExerciseLoggingPage({
  params,
  searchParams,
}: {
  params: Promise<{ workoutId: string; workoutExerciseId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ workoutId, workoutExerciseId }, query] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/workout/${workoutId}/exercise/${workoutExerciseId}`);

  const { data: workout } = await supabase
    .from("workouts")
    .select("id, started_at, status, template_name_snapshot")
    .eq("id", workoutId)
    .eq("user_id", user.id)
    .single();
  if (!workout || workout.status !== "in_progress") notFound();

  const { data: workoutExercise } = await supabase
    .from("workout_exercises")
    .select("id, workout_id, exercise_id, target_sets, target_reps_min, target_reps_max, target_text, exercises(name)")
    .eq("id", workoutExerciseId)
    .eq("workout_id", workoutId)
    .single();
  if (!workoutExercise) notFound();
  const exercise = workoutExercise as WorkoutExercise;

  const [{ data: currentSets }, { data: completedWorkouts }] = await Promise.all([
    supabase
      .from("sets")
      .select("id, set_number, load_kg, reps, rir, set_type")
      .eq("workout_exercise_id", workoutExerciseId)
      .order("set_number"),
    supabase
      .from("workouts")
      .select("id")
      .eq("user_id", user.id)
      .eq("status", "completed")
      .lt("completed_at", workout.started_at)
      .order("completed_at", { ascending: false }),
  ]);

  let previousSets: LoggedSet[] = [];
  if (completedWorkouts?.length) {
    const completedIds = completedWorkouts.map(({ id }) => id);
    const { data: previousExercises } = await supabase
      .from("workout_exercises")
      .select("id, workout_id")
      .eq("exercise_id", exercise.exercise_id)
      .in("workout_id", completedIds);
    const latest = completedIds
      .map((workoutId) => previousExercises?.find((item) => item.workout_id === workoutId))
      .find(Boolean);
    if (latest) {
      const { data } = await supabase
        .from("sets")
        .select("id, set_number, load_kg, reps, rir, set_type")
        .eq("workout_exercise_id", latest.id)
        .eq("set_type", "working")
        .order("set_number");
      previousSets = (data as LoggedSet[] | null) ?? [];
    }
  }

  const sets = (currentSets as LoggedSet[] | null) ?? [];
  const lastSet = sets.at(-1) ?? previousSets.at(-1);

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-5 py-8 pb-12">
      <Link className="text-sm font-medium text-lime-200" href={`/workout/${workoutId}`}>← Back to workout</Link>
      <p className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-lime-200">{workout.template_name_snapshot}</p>
      <h1 className="mt-2 text-3xl font-bold">{exercise.exercises[0]?.name ?? "Exercise"}</h1>
      <p className="mt-2 text-zinc-400">Target: {targetLabel(exercise)}</p>

      <section className="mt-8 rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5">
        <h2 className="font-semibold">Last performance</h2>
        <SetList sets={previousSets} emptyText="No previous completed performance." />
      </section>

      <section className="mt-5 rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5">
        <h2 className="font-semibold">Today</h2>
        <SetList sets={sets} emptyText="No sets logged yet." />
      </section>

      <form action={logSet} className="mt-5 rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5">
        <input type="hidden" name="workoutId" value={workoutId} />
        <input type="hidden" name="workoutExerciseId" value={workoutExerciseId} />
        <h2 className="text-lg font-semibold">Log next set</h2>
        {query.error && <p className="mt-3 text-sm text-red-300" role="alert">{query.error}</p>}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <label className="text-sm font-medium">Weight (lb)<input className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 text-base outline-none focus:border-lime-300" name="loadLb" type="number" min="0" step="0.5" inputMode="decimal" defaultValue={lastSet ? poundsForInput(lastSet.load_kg) : ""} required /></label>
          <label className="text-sm font-medium">Reps<input className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 text-base outline-none focus:border-lime-300" name="reps" type="number" min="1" step="1" inputMode="numeric" required /></label>
          <label className="text-sm font-medium">RIR<input className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 text-base outline-none focus:border-lime-300" name="rir" type="number" min="0" step="0.5" inputMode="decimal" defaultValue={lastSet?.rir ?? ""} required /></label>
        </div>
        <button className="mt-5 w-full rounded-xl bg-lime-200 px-4 py-3 font-semibold text-zinc-950" type="submit">Log set</button>
      </form>
    </main>
  );
}
