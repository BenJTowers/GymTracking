import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Template = { id: string; name: string; description: string | null; is_archived: boolean };

export default async function TemplatesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/settings/templates");
  const { data: templates, error } = await supabase
    .from("workout_templates")
    .select("id, name, description, is_archived")
    .eq("user_id", user.id)
    .eq("is_archived", false)
    .order("created_at");

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-5 py-8">
      <Link className="text-sm font-medium text-lime-200" href="/dashboard">← Dashboard</Link>
      <h1 className="mt-6 text-3xl font-bold">Workout templates</h1>
      <p className="mt-2 text-zinc-400">Changes affect future workouts only.</p>
      {error && <p className="mt-6 rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">Could not load templates.</p>}
      <div className="mt-6 space-y-3">
        {(templates as Template[] | null)?.map((template) => (
          <Link key={template.id} className="block rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5 transition hover:border-lime-200 focus:border-lime-200" href={`/settings/templates/${template.id}`}>
            <h2 className="text-lg font-semibold">{template.name}</h2>
            {template.description && <p className="mt-1 text-sm text-zinc-400">{template.description}</p>}
          </Link>
        ))}
      </div>
    </main>
  );
}
