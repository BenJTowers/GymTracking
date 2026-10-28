"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { lbToKg } from "@/lib/units";

function workoutPath(workoutId: string, error?: string) {
  return error ? `/workout/${workoutId}?error=${encodeURIComponent(error)}` : `/workout/${workoutId}`;
}

async function ownActiveWorkout(workoutId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, workout: null };
  const { data: workout } = await supabase
    .from("workouts")
    .select("id")
    .eq("id", workoutId)
    .eq("user_id", user.id)
    .eq("status", "in_progress")
    .maybeSingle();
  return { supabase, workout };
}

export async function skipExercise(formData: FormData) {
  const workoutId = String(formData.get("workoutId") ?? "");
  const workoutExerciseId = String(formData.get("workoutExerciseId") ?? "");
  const { supabase, workout } = await ownActiveWorkout(workoutId);
  if (!workout) redirect("/dashboard");

  const { error } = await supabase
    .from("workout_exercises")
    .update({ status: "skipped" })
    .eq("id", workoutExerciseId)
    .eq("workout_id", workoutId);
  redirect(workoutPath(workoutId, error?.message));
}

export async function addExercise(formData: FormData) {
  const workoutId = String(formData.get("workoutId") ?? "");
  const exerciseId = String(formData.get("exerciseId") ?? "");
  const { supabase, workout } = await ownActiveWorkout(workoutId);
  if (!workout || !exerciseId) redirect(workoutPath(workoutId, "Choose an exercise."));

  const { data: lastExercise } = await supabase
    .from("workout_exercises")
    .select("position")
    .eq("workout_id", workoutId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const position = (lastExercise?.position ?? 0) + 1;
  const { error } = await supabase.from("workout_exercises").insert({
    workout_id: workoutId,
    exercise_id: exerciseId,
    source_template_exercise_id: null,
    position,
    status: "planned",
  });
  redirect(workoutPath(workoutId, error?.message));
}

export async function finishWorkout(formData: FormData) {
  const workoutId = String(formData.get("workoutId") ?? "");
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const bodyweightRaw = String(formData.get("bodyweightLb") ?? "").trim();
  const bodyweightLb = bodyweightRaw ? Number(bodyweightRaw) : null;
  const { supabase, workout } = await ownActiveWorkout(workoutId);
  if (!workout) redirect("/dashboard");
  if (bodyweightLb !== null && (!Number.isFinite(bodyweightLb) || bodyweightLb <= 0)) {
    redirect(workoutPath(workoutId, "Enter a valid bodyweight or leave it blank."));
  }

  const { error: workoutError } = await supabase
    .from("workouts")
    .update({ status: "completed", completed_at: new Date().toISOString(), notes })
    .eq("id", workoutId)
    .eq("status", "in_progress");
  if (workoutError) redirect(workoutPath(workoutId, workoutError.message));

  if (bodyweightLb !== null) {
    const { data: { user } } = await supabase.auth.getUser();
    const { error: bodyweightError } = await supabase.from("bodyweight_entries").insert({
      user_id: user!.id,
      workout_id: workoutId,
      weight_kg: lbToKg(bodyweightLb),
      recorded_at: new Date().toISOString(),
    });
    if (bodyweightError) redirect(`/history?error=${encodeURIComponent(`Workout completed, but bodyweight was not saved: ${bodyweightError.message}`)}`);
  }
  redirect("/history");
}
