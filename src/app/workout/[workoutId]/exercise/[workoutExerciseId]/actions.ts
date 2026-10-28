"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { lbToKg } from "@/lib/units";

function validNumber(value: FormDataEntryValue | null) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export async function logSet(formData: FormData) {
  const workoutId = String(formData.get("workoutId") ?? "");
  const workoutExerciseId = String(formData.get("workoutExerciseId") ?? "");
  const loadLb = validNumber(formData.get("loadLb"));
  const reps = validNumber(formData.get("reps"));
  const rir = validNumber(formData.get("rir"));
  const returnPath = `/workout/${workoutId}/exercise/${workoutExerciseId}`;

  if (!workoutId || !workoutExerciseId || loadLb === null || loadLb < 0 || reps === null || reps <= 0 || rir === null || rir < 0) {
    redirect(`${returnPath}?error=${encodeURIComponent("Enter a valid weight, reps, and RIR.")}`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("log_set", {
    p_workout_exercise_id: workoutExerciseId,
    p_load_kg: lbToKg(loadLb),
    p_reps: reps,
    p_rir: rir,
    p_set_type: "working",
  });

  if (error) redirect(`${returnPath}?error=${encodeURIComponent(error.message)}`);
  redirect(returnPath);
}
