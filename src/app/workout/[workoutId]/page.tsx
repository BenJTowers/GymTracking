import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatLb } from "@/lib/units";
import { finishWorkout, skipExercise } from "./actions";
import { ExercisePicker } from "./exercise-picker";

type WorkoutExercise = {
  id: string;
  position: number;
  target_sets: number | null;
  target_reps_min: number | null;
  target_reps_max: number | null;
  target_text: string | null;
  status: string;
  exercises: { name: string } | null;
  sets: { id: string; set_number: number; load_kg: number; reps: number; rir: number | null; set_type: string }[];
};

function targetLabel(exercise: WorkoutExercise) {
  if (exercise.target_text) return exercise.target_text;
  if (!exercise.target_sets) return "No target set";
  const reps = exercise.target_reps_min && exercise.target_reps_max
    ? `${exercise.target_reps_min}–${exercise.target_reps_max}`
    : "reps";
  return `${exercise.target_sets} × ${reps}`;
}

export default async function ActiveWorkoutPage({ params, searchParams }: { params: Promise<{ workoutId: string }>; searchParams: Promise<{ error?: string }> }) {
  const { workoutId } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/workout/${workoutId}`);

  const { data: workout } = await supabase
    .from("workouts")
    .select("id, template_name_snapshot, status, started_at")
    .eq("id", workoutId)
    .eq("user_id", user.id)
    .single();
  if (!workout) notFound();

  const [{ data: exercises, error }, { data: availableExercises }] = await Promise.all([
    supabase
    .from("workout_exercises")
    .select("id, position, target_sets, target_reps_min, target_reps_max, target_text, status, exercises(name), sets(id, set_number, load_kg, reps, rir, set_type)")
    .eq("workout_id", workoutId)
    .order("position"),
    supabase
      .from("exercises")
      .select("id, name")
      .eq("is_archived", false)
      .order("name"),
  ]);

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-5 py-8 pb-28">
      <Link className="text-sm font-medium text-lime-200" href="/dashboard">← Dashboard</Link>
      <p className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-lime-200">{workout.status.replace("_", " ")}</p>
      <h1 className="mt-2 text-3xl font-bold">{workout.template_name_snapshot}</h1>
      <p className="mt-2 text-zinc-400">Select an exercise to log your sets.</p>
      {query.error && <p className="mt-5 rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">{query.error}</p>}
      {error && <p className="mt-6 text-sm text-red-300">Could not load exercises.</p>}
      <div className="mt-6 space-y-3">
        {(exercises as WorkoutExercise[] | null)?.map((exercise) => {
          const workingSets = exercise.sets.filter((set) => set.set_type === "working");
          const lastSet = workingSets.at(-1);
          return (
          <div key={exercise.id} className="rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5">
            <div className="flex items-start justify-between gap-3">
              <Link className="block min-w-0 flex-1" href={`/workout/${workoutId}/exercise/${exercise.id}`}>
                <h2 className="text-lg font-semibold">{exercise.exercises?.name ?? "Exercise"}</h2>
                <p className="mt-1 text-sm text-zinc-400">{targetLabel(exercise)}</p>
              </Link>
              <span className="rounded-full bg-lime-200/10 px-2.5 py-1 text-xs font-medium text-lime-200">{workingSets.length}{exercise.target_sets ? ` / ${exercise.target_sets}` : ""} sets</span>
            </div>
            {lastSet && <p className="mt-4 rounded-lg bg-zinc-900 px-3 py-2 text-sm text-zinc-300"><span className="font-medium text-zinc-100">Latest</span><span className="mx-2 text-zinc-600">•</span>{formatLb(lastSet.load_kg)} × {lastSet.reps}{lastSet.rir !== null && <> <span className="text-zinc-600">•</span> {lastSet.rir} RIR</>}</p>}
            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm capitalize text-zinc-500">{exercise.status}</p>
              {exercise.status !== "skipped" && <form action={skipExercise}><input type="hidden" name="workoutId" value={workoutId} /><input type="hidden" name="workoutExerciseId" value={exercise.id} /><button className="text-sm font-medium text-zinc-400 underline underline-offset-4" type="submit">Skip</button></form>}
            </div>
          </div>
        )})}
      </div>
      <section className="mt-8 rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5">
        <h2 className="font-semibold">Add exercise</h2>
        <ExercisePicker workoutId={workoutId} exercises={availableExercises ?? []} />
      </section>
      <section className="mt-5 rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5">
        <h2 className="text-lg font-semibold">Finish workout</h2>
        <form action={finishWorkout} className="mt-4 space-y-4">
          <input type="hidden" name="workoutId" value={workoutId} />
          <label className="block text-sm font-medium">Notes<textarea className="mt-2 min-h-24 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 text-base outline-none focus:border-lime-300" name="notes" placeholder="How did the session feel?" /></label>
          <label className="block text-sm font-medium">Bodyweight (lb, optional)<input className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 text-base outline-none focus:border-lime-300" name="bodyweightLb" type="number" min="0.1" step="0.1" inputMode="decimal" /></label>
          <button className="w-full rounded-xl bg-lime-200 px-4 py-3 font-semibold text-zinc-950" type="submit">Finish workout</button>
        </form>
      </section>
    </main>
  );
}
