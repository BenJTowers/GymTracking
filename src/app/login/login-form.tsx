"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "./actions";

const initialState: LoginState = {};

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <form action={formAction} className="mt-8 space-y-5">
      <input type="hidden" name="next" value={next} />
      <label className="block text-sm font-medium">
        Email
        <input className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-base outline-none focus:border-lime-300" name="email" type="email" autoComplete="email" required />
      </label>
      <label className="block text-sm font-medium">
        Password
        <input className="mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-base outline-none focus:border-lime-300" name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error && <p className="text-sm text-red-300" role="alert">{state.error}</p>}
      <button className="w-full rounded-xl bg-lime-200 px-4 py-3 font-semibold text-zinc-950 disabled:opacity-60" type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
