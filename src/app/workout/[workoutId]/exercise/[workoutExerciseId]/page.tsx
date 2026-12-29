import { notFound } from "next/navigation";
import { session, workout } from "@/lib/data";
import { dateText } from "@/lib/session";
import { Entry } from "./entry";

export const metadata = { title: "Log set" };
export default async function ExerciseLoggingPage({
  params,
}: {
  params: Promise<{ workoutId: string; workoutExerciseId: string }>;
}) {
  const { workoutId, workoutExerciseId } = await params;
  const { db, userId, zone } = await session();
  const current = await workout(workoutId);
  const slot = current.workout_exercises.find((s) => s.id === workoutExerciseId);
  if (!slot) notFound();
  // Both inner joins skip sessions without working sets, across all templates.
  const previous = await db
    .from("workouts")
    .select(
      "id,completed_at,workout_exercises!inner(exercise_id,sets!inner(id,set_number,load_kg,reps,rir))",
    )
    .eq("user_id", userId)
    .eq("status", "completed")
    .lt("completed_at", current.started_at)
    .eq("workout_exercises.exercise_id", slot.exercise_id)
    .eq("workout_exercises.sets.set_type", "working")
    .order("completed_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const prior = previous.data;
  const sets = prior?.workout_exercises[0]?.sets ?? [];
  return (
    <Entry
      key={slot.id}
      current={current}
      slot={slot}
      previous={sets.sort((a, b) => a.set_number - b.set_number)}
      previousId={prior?.id}
      previousDate={prior ? dateText(prior.completed_at, zone) : undefined}
      failed={!!previous.error}
    />
  );
}
