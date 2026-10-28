"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function deleteWorkout(formData: FormData) {
  const workoutId = String(formData.get("workoutId") ?? "");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !workoutId) redirect("/history");

  const { data: workout } = await supabase
    .from("workouts")
    .select("id")
    .eq("id", workoutId)
    .eq("user_id", user.id)
    .eq("status", "completed")
    .maybeSingle();
  if (!workout) redirect("/history");

  const { error } = await supabase.from("workouts").delete().eq("id", workoutId);
  redirect(error ? `/history/${workoutId}?error=${encodeURIComponent(error.message)}` : "/history");
}
