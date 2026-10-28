"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function setFeaturedExercise(formData: FormData) {
  const exerciseId = String(formData.get("exerciseId") ?? "");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !exerciseId) redirect("/analytics");
  const { error } = await supabase.from("profiles").update({ featured_exercise_id: exerciseId }).eq("id", user.id);
  redirect(error ? `/analytics?error=${encodeURIComponent(error.message)}` : "/analytics");
}
