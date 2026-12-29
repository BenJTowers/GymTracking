"use server";
import { createClient } from "@/lib/supabase/server";
import { destination, timezone } from "@/lib/session";
import { cookies } from "next/headers";

export async function signIn(data: FormData) {
  const email = String(data.get("email") ?? "").trim();
  const password = String(data.get("password") ?? "");
  if (
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
    email.length > 254 ||
    !password ||
    password.length > 1024
  )
    return { error: "Enter a valid email and password." };
  const db = await createClient();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error)
    return {
      error:
        error.status === 429
          ? "Too many attempts. Wait a minute before trying again."
          : !error.status || error.status >= 500
            ? "Couldn’t reach the sign-in service. Please try again."
            : "Check your email and password and try again.",
    };
  (await cookies()).set("gym-zone", timezone(String(data.get("zone"))), {
    maxAge: 31536000,
    path: "/",
    sameSite: "lax",
  });
  return { go: destination(String(data.get("next"))), reload: true };
}
