"use server";
import { createClient } from "@/lib/supabase/server";
export async function signOut() {
  const db = await createClient();
  const { error } = await db.auth.signOut({ scope: "local" });
  if (error) return { error: "Couldn’t sign out. Check your connection and retry." };
  return { go: "/login", reload: true };
}
