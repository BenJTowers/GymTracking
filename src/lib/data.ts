import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isId, timezone, type Workout, type Option, type Plan } from "./session";
import { exerciseName, programOrder } from "./training";

export const session = cache(async () => {
  const db = await createClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (!user) {
    if (error && (error.status === 0 || (error.status ?? 0) >= 500 || error.status === 429))
      throw new Error("Session unavailable");
    redirect("/login");
  }
  const zone = timezone((await cookies()).get("gym-zone")?.value);
  return { db, userId: user.id, zone };
});
export function checked<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw new Error("Unable to load training data");
  return result.data;
}
export const activeSession = cache(async () => {
  const { db, userId } = await session();
  return checked(
    await db
      .from("workouts")
      .select("id,template_name_snapshot,started_at")
      .eq("user_id", userId)
      .eq("status", "in_progress")
      .maybeSingle(),
  );
});
export const catalog = cache(async () => {
  const { db } = await session();
  const rows = checked(
    await db.from("exercises").select("id,name").eq("is_archived", false).order("name"),
  );
  return (rows ?? []).map((e: Option) => ({ ...e, name: exerciseName(e.name) }));
});
export async function plans(id?: string) {
  if (id !== undefined && !isId(id)) notFound();
  const { db, userId } = await session();
  let query = db
    .from("workout_templates")
    .select(
      "id,name,description,workout_template_exercises(id,exercise_id,position,target_sets,target_reps_min,target_reps_max,target_text,notes,exercises(name))",
    )
    .eq("user_id", userId)
    .eq("is_archived", false)
    .order("created_at");
  if (id) query = query.eq("id", id);
  const list = (checked(await query) ?? []) as unknown as Plan[];
  for (const t of list) t.workout_template_exercises.sort((a, b) => a.position - b.position);
  return list.sort(programOrder);
}
export async function workout(id: string, completed = false): Promise<Workout> {
  if (!isId(id)) notFound();
  const { db, userId } = await session();
  const row = checked(
    await db
      .from("workouts")
      .select(
        "id,template_name_snapshot,status,started_at,completed_at,notes,workout_exercises(id,exercise_id,position,target_sets,target_reps_min,target_reps_max,target_text,status,notes,exercises(name),sets(id,set_number,load_kg,reps,rir,created_at))",
      )
      .eq("user_id", userId)
      .eq("id", id)
      .eq("workout_exercises.sets.set_type", "working")
      .maybeSingle(),
  ) as unknown as Workout | null;
  if (!row) notFound();
  if (!completed && row.status === "completed") redirect("/history/" + id);
  if (row.status !== (completed ? "completed" : "in_progress")) notFound();
  row.workout_exercises.sort((a, b) => a.position - b.position);
  for (const s of row.workout_exercises) s.sets.sort((a, b) => a.set_number - b.set_number);
  return row;
}

export type ActionResult = {
  error?: string;
  message?: string;
  go?: string;
  reload?: boolean;
  conflict?: boolean;
};
export type Mutation = (form: FormData) => Promise<ActionResult>;
export const invalid = { error: "Check the highlighted values and try again." };
export const unavailable = { error: "Couldn’t save. Check your connection and try again." };
export const expired = { error: "Sign in again to continue.", go: "/login", reload: true };
export const field = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
export async function account() {
  const db = await createClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error && (error.status === 0 || (error.status ?? 0) >= 500 || error.status === 429))
    throw new Error("Session unavailable");
  return { db, userId: user?.id };
}
