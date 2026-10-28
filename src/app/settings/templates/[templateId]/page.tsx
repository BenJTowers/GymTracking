import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addTemplateExercise, archiveTemplate, moveTemplateExercise, removeTemplateExercise, updateTemplate, updateTemplateExercise } from "../actions";

type TemplateExercise = {
  id: string;
  position: number;
  target_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  target_text: string | null;
  notes: string | null;
  exercises: { name: string } | null;
};

export default async function TemplateEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ templateId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ templateId }, query] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/settings/templates/${templateId}`);
  const { data: template } = await supabase
    .from("workout_templates")
    .select("id, name, description")
    .eq("id", templateId)
    .eq("user_id", user.id)
    .eq("is_archived", false)
    .maybeSingle();
  if (!template) notFound();

  const [{ data: templateExercises }, { data: availableExercises }] = await Promise.all([
    supabase
      .from("workout_template_exercises")
      .select("id, position, target_sets, target_reps_min, target_reps_max, target_text, notes, exercises(name)")
      .eq("template_id", templateId)
      .order("position"),
    supabase.from("exercises").select("id, name").eq("is_archived", false).order("name"),
  ]);

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-5 py-8 pb-12">
      <Link className="text-sm font-medium text-lime-200" href="/settings/templates">← Templates</Link>
      <h1 className="mt-6 text-3xl font-bold">Edit template</h1>
      {query.error && <p className="mt-5 rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">{query.error}</p>}

      <form action={updateTemplate} className="mt-6 rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5 space-y-4">
        <input type="hidden" name="templateId" value={templateId} />
        <label className="block text-sm font-medium">Template name<input className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 outline-none focus:border-lime-300" name="name" defaultValue={template.name} required /></label>
        <label className="block text-sm font-medium">Description<input className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 outline-none focus:border-lime-300" name="description" defaultValue={template.description ?? ""} /></label>
        <button className="w-full rounded-xl bg-zinc-100 px-4 py-3 font-semibold text-zinc-950" type="submit">Save template details</button>
      </form>

      <h2 className="mt-8 text-xl font-semibold">Exercises</h2>
      <div className="mt-4 space-y-4">
        {(templateExercises as TemplateExercise[] | null)?.map((exercise, index, all) => (
          <section key={exercise.id} className="rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5">
            <div className="flex items-start justify-between gap-3"><h3 className="text-lg font-semibold">{exercise.exercises?.name ?? "Exercise"}</h3><span className="rounded-full bg-zinc-800 px-2.5 py-1 text-xs text-zinc-400">#{index + 1}</span></div>
            <form action={updateTemplateExercise} className="mt-4">
              <input type="hidden" name="templateId" value={templateId} /><input type="hidden" name="templateExerciseId" value={exercise.id} />
              <div className="grid grid-cols-3 gap-3">
                <label className="text-xs font-medium text-zinc-400">Sets<input className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-base text-zinc-100 outline-none focus:border-lime-300" name="targetSets" type="number" min="1" defaultValue={exercise.target_sets} required /></label>
                <label className="text-xs font-medium text-zinc-400">Min reps<input className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-base text-zinc-100 outline-none focus:border-lime-300" name="repsMin" type="number" min="1" defaultValue={exercise.target_reps_min} required /></label>
                <label className="text-xs font-medium text-zinc-400">Max reps<input className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-base text-zinc-100 outline-none focus:border-lime-300" name="repsMax" type="number" min="1" defaultValue={exercise.target_reps_max} required /></label>
              </div>
              <label className="mt-3 block text-xs font-medium text-zinc-400">Custom target text (optional)<input className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-base text-zinc-100 outline-none focus:border-lime-300" name="targetText" placeholder="e.g. 20–40 sec / side" defaultValue={exercise.target_text ?? ""} /></label>
              <label className="mt-3 block text-xs font-medium text-zinc-400">Notes<input className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-base text-zinc-100 outline-none focus:border-lime-300" name="notes" defaultValue={exercise.notes ?? ""} /></label>
              <button className="mt-4 w-full rounded-xl bg-zinc-100 px-4 py-3 text-sm font-semibold text-zinc-950" type="submit">Save exercise</button>
            </form>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <form action={moveTemplateExercise}><input type="hidden" name="templateId" value={templateId} /><input type="hidden" name="templateExerciseId" value={exercise.id} /><input type="hidden" name="direction" value="up" /><button className="w-full rounded-lg border border-zinc-700 px-2 py-2 text-sm disabled:opacity-30" type="submit" disabled={index === 0}>Move up</button></form>
              <form action={moveTemplateExercise}><input type="hidden" name="templateId" value={templateId} /><input type="hidden" name="templateExerciseId" value={exercise.id} /><input type="hidden" name="direction" value="down" /><button className="w-full rounded-lg border border-zinc-700 px-2 py-2 text-sm disabled:opacity-30" type="submit" disabled={index === all.length - 1}>Move down</button></form>
              <form action={removeTemplateExercise}><input type="hidden" name="templateId" value={templateId} /><input type="hidden" name="templateExerciseId" value={exercise.id} /><button className="w-full rounded-lg border border-red-900 px-2 py-2 text-sm text-red-300" type="submit">Remove</button></form>
            </div>
          </section>
        ))}
      </div>

      <section className="mt-6 rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5"><h2 className="font-semibold">Add exercise</h2><form action={addTemplateExercise} className="mt-3 flex gap-2"><input type="hidden" name="templateId" value={templateId} /><select className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 text-sm outline-none focus:border-lime-300" name="exerciseId" defaultValue=""><option value="" disabled>Choose an exercise</option>{availableExercises?.map((exercise) => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}</select><button className="rounded-xl bg-zinc-100 px-4 py-3 text-sm font-semibold text-zinc-950" type="submit">Add</button></form></section>
      <form action={archiveTemplate} className="mt-6"><input type="hidden" name="templateId" value={templateId} /><button className="w-full rounded-xl border border-red-900 px-4 py-3 text-sm font-semibold text-red-300" type="submit">Archive template</button></form>
    </main>
  );
}
