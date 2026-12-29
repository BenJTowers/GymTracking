"use server";
import { account, field, invalid, expired } from "@/lib/data";
import { isId } from "@/lib/session";

export async function startWorkout(data: FormData) {
  const id = field(data, "templateId");
  if (!isId(id)) return invalid;
  const { db, userId } = await account();
  if (!userId) return expired;
  const template = await db
    .from("workout_templates")
    .select("id,workout_template_exercises!inner(id)")
    .eq("id", id)
    .eq("user_id", userId)
    .eq("is_archived", false)
    .maybeSingle();
  if (template.error || !template.data)
    return { error: "Unable to start. Check the template has exercises and try again." };
  const result = await db.rpc("start_workout", { p_template_id: id });
  if (!result.error && isId(result.data)) return { go: "/workout/" + result.data };
  // The unique active-session index also covers retries after a lost response.
  const active = await db
    .from("workouts")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "in_progress")
    .maybeSingle();
  if (active.data) return { go: "/workout/" + active.data.id };
  return { error: "Couldn’t start your workout. Check your connection and try again." };
}
