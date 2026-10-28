"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function startWorkout(formData: FormData) {
  const templateId = String(formData.get("templateId") ?? "");
  if (!templateId) redirect("/workout/start?error=Choose%20a%20template.");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_workout", { p_template_id: templateId });

  if (error || !data) {
    const message = error?.message ?? "Could not start workout.";
    redirect(`/workout/start?error=${encodeURIComponent(message)}`);
  }

  redirect(`/workout/${data}`);
}
