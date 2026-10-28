import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatLb } from "@/lib/units";
import { DeleteWorkoutButton } from "./delete-workout-button";

type Set = { id: string; set_number: number; load_kg: number; reps: number; rir: number | null; set_type: string };
type WorkoutExercise = { id: string; position: number; target_text: string | null; exercises: { name: string } | null; sets: Set[] };

export default async function WorkoutHistoryDetailPage({ params }: { params: Promise<{ workoutId: string }> }) {
  const { workoutId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/history/${workoutId}`);

  const [{ data: workout }, { data: bodyweight }] = await Promise.all([
    supabase
      .from("workouts")
      .select("id, template_name_snapshot, completed_at, notes")
      .eq("id", workoutId)
      .eq("user_id", user.id)
      .eq("status", "completed")
      .maybeSingle(),
    supabase
      .from("bodyweight_entries")
      .select("weight_kg")
      .eq("workout_id", workoutId)
      .maybeSingle(),
  ]);
  if (!workout) notFound();

  const { data: exercises } = await supabase
    .from("workout_exercises")
    .select("id, position, target_text, exercises(name), sets(id, set_number, load_kg, reps, rir, set_type)")
    .eq("workout_id", workoutId)
    .order("position");

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-5 py-8 pb-12">
      <Link className="text-sm font-medium text-lime-200" href="/history">← Workout history</Link>
      <h1 className="mt-6 text-3xl font-bold">{workout.template_name_snapshot}</h1>
      <p className="mt-2 text-sm text-zinc-400">{workout.completed_at ? new Date(workout.completed_at).toLocaleString() : "Completed"}</p>
      {(workout.notes || bodyweight) && <section className="mt-6 rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5">
        {bodyweight && <p className="text-sm text-zinc-300"><span className="font-medium text-zinc-100">Bodyweight</span><span className="mx-2 text-zinc-600">•</span>{formatLb(bodyweight.weight_kg)}</p>}
        {workout.notes && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-300">{workout.notes}</p>}
      </section>}
      <div className="mt-6 space-y-4">
        {(exercises as WorkoutExercise[] | null)?.map((exercise) => {
          const workingSets = exercise.sets.filter((set) => set.set_type === "working");
          return <section key={exercise.id} className="rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5">
            <h2 className="text-lg font-semibold">{exercise.exercises?.name ?? "Exercise"}</h2>
            {exercise.target_text && <p className="mt-1 text-sm text-zinc-500">Target: {exercise.target_text}</p>}
            {workingSets.length ? <div className="mt-4 overflow-hidden rounded-xl border border-zinc-800">
              <div className="grid grid-cols-[0.7fr_1.2fr_0.8fr_0.8fr] gap-2 bg-zinc-900 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500"><span>Set</span><span>Weight</span><span>Reps</span><span>RIR</span></div>
              {workingSets.map((set) => <div className="grid grid-cols-[0.7fr_1.2fr_0.8fr_0.8fr] gap-2 border-t border-zinc-800 px-3 py-3 text-sm" key={set.id}><span className="text-zinc-400">{set.set_number}</span><span className="font-semibold">{formatLb(set.load_kg)}</span><span>{set.reps}</span><span>{set.rir ?? "—"}</span></div>)}
            </div> : <p className="mt-3 text-sm text-zinc-500">No working sets logged.</p>}
          </section>;
        })}
      </div>
      <div className="mt-8">
        <DeleteWorkoutButton workoutId={workoutId} />
      </div>
    </main>
  );
}
