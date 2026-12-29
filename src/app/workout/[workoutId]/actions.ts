"use server";
import { account, field, invalid, expired, unavailable } from "@/lib/data";
import { additionTarget } from "@/lib/training";
import { positive, bodyweight, isId } from "@/lib/session";
import { lbToKg } from "@/lib/units";

export async function adjustSession(form: FormData) {
  const id = field(form, "workoutId"),
    item = field(form, "item"),
    action = field(form, "change");
  const sets = positive(form.get("sets"));
  if (
    !isId(id) ||
    !isId(item) ||
    !["add", "skip", "restore", "target"].includes(action) ||
    (action === "target" && !sets)
  )
    return invalid;
  const { db, userId } = await account();
  if (!userId) return expired;
  let target = null;
  if (action === "add") {
    const { data } = await db
      .from("exercises")
      .select("name")
      .eq("id", item)
      .eq("is_archived", false)
      .maybeSingle();
    if (!data) return unavailable;
    target = additionTarget(data.name);
  }
  const { error } = await db.rpc("adjust_training_session", {
    p_workout: id,
    p_item: item,
    p_action: action,
    p_sets: target?.target_sets ?? sets,
    p_low: target?.target_reps_min ?? null,
    p_high: target?.target_reps_max ?? null,
    p_text: target?.target_text ?? null,
  });
  if (error?.code === "23505") return { error: "That exercise is already in this workout." };
  return error
    ? unavailable
    : {
        message:
          action === "add"
            ? "Exercise added"
            : action === "skip"
              ? "Exercise skipped"
              : action === "restore"
                ? "Exercise restored"
                : "Set target saved",
      };
}

export async function finishWorkout(form: FormData) {
  const id = field(form, "workoutId"),
    notes = field(form, "notes");
  const weight = bodyweight(field(form, "bodyweightLb"));
  if (!isId(id) || notes.length > 4000 || field(form, "confirm") !== "yes") return invalid;
  if (weight === false) return { error: "Enter a valid bodyweight in pounds or leave it blank." };
  const { db, userId } = await account();
  if (!userId) return expired;
  const { error } = await db.rpc("finish_training_session", {
    p_workout: id,
    p_notes: notes || null,
    p_weight: weight ? lbToKg(weight) : null,
  });
  if (error)
    return {
      error: "Couldn’t confirm the save. Check your connection and retry. Your notes are still here.",
    };
  return { go: "/history/" + id };
}
