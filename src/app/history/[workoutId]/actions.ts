"use server";
import { account, expired, field, invalid } from "@/lib/data";
import { isId } from "@/lib/session";
export async function deleteWorkout(form: FormData) {
  const id = field(form, "workoutId");
  if (!isId(id) || field(form, "confirm") !== "yes") return invalid;
  const { db, userId } = await account();
  if (!userId) return expired;
  const { error } = await db
    .from("workouts")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .eq("status", "completed")
    .select("id")
    .single();
  return error
    ? { error: "Couldn’t delete this workout. Refresh to check its status." }
    : { go: "/history" };
}
