"use client";

import { deleteWorkout } from "./actions";

export function DeleteWorkoutButton({ workoutId }: { workoutId: string }) {
  return (
    <form action={deleteWorkout} onSubmit={(event) => {
      if (!window.confirm("Delete this workout and its logged sets? This cannot be undone.")) event.preventDefault();
    }}>
      <input type="hidden" name="workoutId" value={workoutId} />
      <button className="w-full rounded-xl border border-red-900 px-4 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-950/40" type="submit">
        Delete workout
      </button>
    </form>
  );
}
