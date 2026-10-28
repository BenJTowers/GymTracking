import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { startWorkout } from "./actions";

type Template = { id: string; name: string; description: string | null };

export default async function StartWorkoutPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/workout/start");

  const [{ data: templates, error }, query] = await Promise.all([
    supabase
      .from("workout_templates")
      .select("id, name, description")
      .eq("user_id", user.id)
      .eq("is_archived", false)
      .order("created_at"),
    searchParams,
  ]);

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-5 py-8">
      <Link className="text-sm font-medium text-lime-200" href="/dashboard">← Dashboard</Link>
      <h1 className="mt-6 text-3xl font-bold">Choose workout</h1>
      <p className="mt-2 text-zinc-400">Your template will be copied into a new workout.</p>
      {(query.error || error) && <p className="mt-5 rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">{query.error ?? "Could not load templates."}</p>}
      {!error && templates?.length === 0 && <p className="mt-8 rounded-xl border border-zinc-800 bg-[var(--surface)] p-5 text-zinc-400">No active templates found.</p>}
      <div className="mt-6 space-y-3">
        {(templates as Template[] | null)?.map((template) => (
          <form key={template.id} action={startWorkout}>
            <input type="hidden" name="templateId" value={template.id} />
            <button className="w-full rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5 text-left transition hover:border-lime-200 focus:border-lime-200" type="submit">
              <span className="block text-lg font-semibold">{template.name}</span>
              {template.description && <span className="mt-1 block text-sm text-zinc-400">{template.description}</span>}
            </button>
          </form>
        ))}
      </div>
    </main>
  );
}
