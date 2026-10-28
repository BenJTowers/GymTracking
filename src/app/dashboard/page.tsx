import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";
import { DashboardAnalytics } from "@/components/dashboard-analytics";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: activeWorkout }, { data: recentWorkouts }] = await Promise.all([
    supabase
      .from("workouts")
      .select("id, template_name_snapshot, started_at")
      .eq("user_id", user.id)
      .eq("status", "in_progress")
      .maybeSingle(),
    supabase
      .from("workouts")
      .select("id, template_name_snapshot, completed_at, status")
      .eq("user_id", user.id)
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(3),
  ]);

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-5 py-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime-200">Gym Tracker</p>
          <h1 className="mt-2 text-3xl font-bold">Welcome back.</h1>
          <p className="mt-1 text-sm text-zinc-400">{user.email}</p>
        </div>
        <form action={signOut}>
          <button className="rounded-lg border border-zinc-700 px-3 py-2 text-sm font-medium text-zinc-200" type="submit">Log out</button>
        </form>
      </header>

      <section className="mt-10 rounded-2xl border border-zinc-800 bg-[var(--surface)] p-5">
        <h2 className="text-xl font-semibold">{activeWorkout ? "Workout in progress" : "Ready to train?"}</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          {activeWorkout ? `${activeWorkout.template_name_snapshot} is waiting for you.` : "Choose a template and start logging your session."}
        </p>
        <Link className="mt-5 block w-full rounded-xl bg-lime-200 px-4 py-3 text-center font-semibold text-zinc-950" href={activeWorkout ? `/workout/${activeWorkout.id}` : "/workout/start"}>
          {activeWorkout ? "Resume workout" : "Record workout"}
        </Link>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between gap-4"><h2 className="text-lg font-semibold">Recent workouts</h2><Link className="text-sm font-medium text-lime-200" href="/history">View all</Link></div>
        {recentWorkouts?.length ? (
          <div className="mt-3 space-y-2">
            {recentWorkouts.map((workout) => (
              <div key={workout.id} className="rounded-xl border border-zinc-800 bg-[var(--surface)] px-4 py-3">
                <p className="font-medium">{workout.template_name_snapshot}</p>
                <p className="mt-1 text-sm text-zinc-500">{workout.completed_at ? new Date(workout.completed_at).toLocaleDateString() : "Completed"}</p>
              </div>
            ))}
          </div>
        ) : <p className="mt-3 text-sm text-zinc-500">Your completed workouts will appear here.</p>}
      </section>

      <DashboardAnalytics userId={user.id} />

      <Link className="mt-8 block w-full rounded-xl border border-zinc-700 bg-[var(--surface)] px-4 py-4 text-center font-semibold text-zinc-100 transition hover:border-lime-200 hover:text-lime-200" href="/settings/templates">
        Edit workout templates
      </Link>
    </main>
  );
}
