"use server";
import { account, field, expired, unavailable } from "@/lib/data";
import { isId } from "@/lib/session";
import { readSet } from "@/lib/training";
import { lbToKg } from "@/lib/units";

export async function logSet(form: FormData) {
  const workoutId = field(form, "workoutId"),
    exerciseId = field(form, "workoutExerciseId"),
    edit = field(form, "setId");
  const expected = Number(form.get("expected"));
  const entry = readSet(form);
  if (
    !isId(workoutId) ||
    !isId(exerciseId) ||
    (edit && !isId(edit)) ||
    !form.has("expected") ||
    !Number.isInteger(expected) ||
    expected < 0 ||
    !entry
  )
    return { error: "Check weight, whole reps or seconds, and optional RIR (0–10)." };
  const { db, userId } = await account();
  if (!userId) return expired;
  // The RPC locks the active session, verifies ownership and checks the count in one transaction.
  const { error, data } = await db.rpc("save_working_set", {
    p_workout: workoutId,
    p_exercise: exerciseId,
    p_expected: expected,
    p_load: lbToKg(entry.loadLb),
    p_count: entry.reps,
    p_effort: entry.rir,
    p_edit: edit || null,
  });
  if (error?.code === "PT409")
    return { error: "Sets changed. Review today’s sets before logging again.", conflict: true };
  if (error || !data) return unavailable;
  return { message: edit ? "Set updated" : "Set logged" };
}
