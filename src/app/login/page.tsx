import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md items-center px-5">
      <section className="w-full rounded-2xl border border-zinc-800 bg-[var(--surface)] p-6 shadow-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime-200">Gym Tracker</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Ready to train?</h1>
        <p className="mt-2 text-zinc-400">Sign in to record your workout.</p>
        <LoginForm next={next ?? "/dashboard"} />
      </section>
    </main>
  );
}
