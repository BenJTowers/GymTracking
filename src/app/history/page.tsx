import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Workout = { id: string; template_name_snapshot: string; completed_at: string | null; notes: string | null };

export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [query, supabase] = await Promise.all([searchParams, createClient()]);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/history");
  const { data: workouts, error } = await supabase
    .from("workouts")
    .select("id, template_name_snapshot, completed_at, notes")
    .eq("user_id", user.id)
    .eq("status", "completed")
    .order("completed_at", { ascending: false });

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-5 py-8">
      <Link className="text-sm font-medium text-lime-200" href="/dashboard">← Dashboard</Link>
      <h1 className="mt-6 text-3xl font-bold">Workout history</h1>
      {(query.error || error) && <p className="mt-5 rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">{query.error ?? "Could not load workout history."}</p>}
      <div className="mt-6 space-y-3">
        {(workouts as Workout[] | null)?.map((workout) => (
          <Link key={workout.id} className="block rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5 transition hover:border-lime-200 focus:border-lime-200" href={`/history/${workout.id}`}>
            <h2 className="text-lg font-semibold">{workout.template_name_snapshot}</h2>
            <p className="mt-1 text-sm text-zinc-400">{workout.completed_at ? new Date(workout.completed_at).toLocaleString() : "Completed"}</p>
            {workout.notes && <p className="mt-3 text-sm leading-6 text-zinc-300">{workout.notes}</p>}
          </Link>
        ))}
        {!error && !workouts?.length && <p className="rounded-xl border border-zinc-800 bg-[var(--surface)] p-5 text-sm text-zinc-400">Completed workouts will appear here.</p>}
      </div>
    </main>
  );
}
