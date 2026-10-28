"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function templatePath(templateId: string, error?: string) {
  return error ? `/settings/templates/${templateId}?error=${encodeURIComponent(error)}` : `/settings/templates/${templateId}`;
}

async function ownTemplate(templateId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, template: null };
  const { data: template } = await supabase
    .from("workout_templates")
    .select("id")
    .eq("id", templateId)
    .eq("user_id", user.id)
    .maybeSingle();
  return { supabase, template };
}

function integer(value: FormDataEntryValue | null) {
  const number = Number(value);
  return Number.isInteger(number) ? number : null;
}

export async function updateTemplate(formData: FormData) {
  const templateId = String(formData.get("templateId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const { supabase, template } = await ownTemplate(templateId);
  if (!template || !name) redirect(templatePath(templateId, "Enter a template name."));
  const { error } = await supabase.from("workout_templates").update({ name, description }).eq("id", templateId);
  redirect(templatePath(templateId, error?.message));
}

export async function updateTemplateExercise(formData: FormData) {
  const templateId = String(formData.get("templateId") ?? "");
  const templateExerciseId = String(formData.get("templateExerciseId") ?? "");
  const targetSets = integer(formData.get("targetSets"));
  const repsMin = integer(formData.get("repsMin"));
  const repsMax = integer(formData.get("repsMax"));
  const targetText = String(formData.get("targetText") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const { supabase, template } = await ownTemplate(templateId);
  if (!template) redirect("/settings/templates");
  if (targetSets === null || targetSets < 1 || repsMin === null || repsMin < 1 || repsMax === null || repsMax < repsMin) {
    redirect(templatePath(templateId, "Use valid sets and a valid rep range."));
  }
  const { error } = await supabase
    .from("workout_template_exercises")
    .update({ target_sets: targetSets, target_reps_min: repsMin, target_reps_max: repsMax, target_text: targetText, notes })
    .eq("id", templateExerciseId)
    .eq("template_id", templateId);
  redirect(templatePath(templateId, error?.message));
}

export async function removeTemplateExercise(formData: FormData) {
  const templateId = String(formData.get("templateId") ?? "");
  const templateExerciseId = String(formData.get("templateExerciseId") ?? "");
  const { supabase, template } = await ownTemplate(templateId);
  if (!template) redirect("/settings/templates");
  const { error } = await supabase.from("workout_template_exercises").delete().eq("id", templateExerciseId).eq("template_id", templateId);
  redirect(templatePath(templateId, error?.message));
}

export async function addTemplateExercise(formData: FormData) {
  const templateId = String(formData.get("templateId") ?? "");
  const exerciseId = String(formData.get("exerciseId") ?? "");
  const { supabase, template } = await ownTemplate(templateId);
  if (!template || !exerciseId) redirect(templatePath(templateId, "Choose an exercise."));
  const { data: last } = await supabase
    .from("workout_template_exercises")
    .select("position")
    .eq("template_id", templateId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from("workout_template_exercises").insert({
    template_id: templateId,
    exercise_id: exerciseId,
    position: (last?.position ?? 0) + 1,
    target_sets: 3,
    target_reps_min: 8,
    target_reps_max: 12,
  });
  redirect(templatePath(templateId, error?.message));
}

export async function moveTemplateExercise(formData: FormData) {
  const templateId = String(formData.get("templateId") ?? "");
  const templateExerciseId = String(formData.get("templateExerciseId") ?? "");
  const direction = String(formData.get("direction") ?? "");
  const { supabase, template } = await ownTemplate(templateId);
  if (!template) redirect("/settings/templates");
  const { data: exercises } = await supabase
    .from("workout_template_exercises")
    .select("id, position")
    .eq("template_id", templateId)
    .order("position");
  const index = exercises?.findIndex((exercise) => exercise.id === templateExerciseId) ?? -1;
  const swapIndex = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || !exercises || swapIndex < 0 || swapIndex >= exercises.length) redirect(templatePath(templateId));
  const current = exercises[index];
  const neighbor = exercises[swapIndex];
  const { error: firstError } = await supabase.from("workout_template_exercises").update({ position: neighbor.position }).eq("id", current.id);
  const { error: secondError } = firstError ? { error: firstError } : await supabase.from("workout_template_exercises").update({ position: current.position }).eq("id", neighbor.id);
  redirect(templatePath(templateId, secondError?.message));
}

export async function archiveTemplate(formData: FormData) {
  const templateId = String(formData.get("templateId") ?? "");
  const { supabase, template } = await ownTemplate(templateId);
  if (!template) redirect("/settings/templates");
  await supabase.from("workout_templates").update({ is_archived: true }).eq("id", templateId);
  redirect("/settings/templates");
}
