"use server";
import { account, field, invalid, expired, unavailable } from "@/lib/data";
import { isId, positive } from "@/lib/session";
import { additionTarget } from "@/lib/training";

export async function changeTemplate(form: FormData) {
  const id = field(form, "templateId"),
    slot = field(form, "item"),
    action = field(form, "change");
  if (!isId(id)) return invalid;
  const { db, userId } = await account();
  if (!userId) return expired;
  const template = db.from("workout_templates");
  const own = await template
    .select("id")
    .eq("id", id)
    .eq("user_id", userId)
    .eq("is_archived", false)
    .maybeSingle();
  if (!own.data) return unavailable;
  const confirm = field(form, "confirm") === "yes";
  if (action === "details" || action === "archive") {
    const name = field(form, "name"),
      description = field(form, "description") || null;
    const archive = action === "archive";
    if (archive ? !confirm : !name || name.length > 80 || (description?.length ?? 0) > 240)
      return invalid;
    const { error } = await template
      .update(archive ? { is_archived: true } : { name, description })
      .eq("user_id", userId)
      .eq("id", id)
      .eq("is_archived", false)
      .select("id")
      .single();
    if (error) return unavailable;
    return archive ? { go: "/settings/templates" } : { message: "Template saved" };
  }
  if (!isId(slot)) return invalid;
  const table = db.from("workout_template_exercises");
  if (action === "add") {
    const [last, item] = await Promise.all([
      table
        .select("position")
        .eq("template_id", id)
        .order("position", { ascending: false })
        .limit(1)
        .maybeSingle(),
      db.from("exercises").select("name").eq("id", slot).eq("is_archived", false).maybeSingle(),
    ]);
    if (last.error || !item.data) return unavailable;
    const { error } = await table.insert({
      template_id: id,
      exercise_id: slot,
      position: (last.data?.position ?? 0) + 1,
      ...(additionTarget(item.data.name) ?? { target_sets: 3, target_reps_min: 8, target_reps_max: 12 }),
    });
    if (error?.code === "23505") return { error: "Exercise is already on this template." };
    return error ? unavailable : { message: "Exercise added" };
  }
  if (action === "up" || action === "down") {
    const { error } = await db.rpc("move_template_slot", {
      p_template: id,
      p_slot: slot,
      p_step: action === "up" ? -1 : 1,
    });
    return error ? unavailable : { message: "Order saved" };
  }
  if (action === "remove" && confirm) {
    const { error } = await table.delete().eq("id", slot).eq("template_id", id).select("id").single();
    return error ? unavailable : { message: "Exercise removed" };
  }
  if (action !== "edit") return invalid;
  const sets = positive(form.get("sets")),
    low = positive(form.get("low")),
    high = positive(form.get("high"));
  const text = field(form, "text").replace(
    /^\d+[–-]\d+(?= (?:sec(?: \/ side)?|\/ leg)$)/,
    `${low}–${high}`,
  );
  const notes = field(form, "notes");
  if (!sets || !low || !high || low > high || text.length > 120 || notes.length > 500)
    return { error: "Use positive targets and a maximum at least as high as the minimum." };
  const { error } = await table
    .update({
      target_sets: sets,
      target_reps_min: low,
      target_reps_max: high,
      target_text: text || null,
      notes: notes || null,
    })
    .eq("id", slot)
    .eq("template_id", id)
    .select("id")
    .single();
  return error ? unavailable : { message: "Targets saved" };
}
