"use server";
import { account, expired, field, invalid, unavailable } from "@/lib/data";
import { isId } from "@/lib/session";
export async function setFeaturedExercise(form: FormData) {
  const id = field(form, "exerciseId");
  if (!isId(id)) return invalid;
  const { db, userId } = await account();
  if (!userId) return expired;
  const item = await db
    .from("exercises")
    .select("id")
    .eq("id", id)
    .eq("is_archived", false)
    .maybeSingle();
  if (!item.data) return unavailable;
  const { error } = await db
    .from("profiles")
    .update({ featured_exercise_id: id })
    .eq("id", userId)
    .select("id")
    .single();
  return error ? unavailable : { message: "Featured exercise saved" };
}
