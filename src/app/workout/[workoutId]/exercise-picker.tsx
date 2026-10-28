"use client";

import { useMemo, useState } from "react";
import { addExercise } from "./actions";

type Exercise = { id: string; name: string };

export function ExercisePicker({ workoutId, exercises }: { workoutId: string; exercises: Exercise[] }) {
  const [query, setQuery] = useState("");
  const [selectedExerciseId, setSelectedExerciseId] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const matchingExercises = useMemo(() => {
    const search = query.trim().toLowerCase();
    return search ? exercises.filter((exercise) => exercise.name.toLowerCase().includes(search)) : exercises;
  }, [exercises, query]);

  return (
    <form action={addExercise} className="mt-3">
      <input type="hidden" name="workoutId" value={workoutId} />
      <input type="hidden" name="exerciseId" value={selectedExerciseId} />
      <div className="relative">
        <label className="sr-only" htmlFor="exercise-search">Search exercises</label>
        <input
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-3 text-base outline-none focus:border-lime-300"
          id="exercise-search"
          onChange={(event) => { setQuery(event.target.value); setSelectedExerciseId(""); setIsOpen(true); }}
          onBlur={() => setTimeout(() => setIsOpen(false), 100)}
          onFocus={() => setIsOpen(true)}
          onKeyDown={(event) => { if (event.key === "Escape") setIsOpen(false); }}
          placeholder="Search exercises"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="exercise-options"
          type="search"
          value={query}
        />
        {isOpen && (
          <div id="exercise-options" className="absolute z-10 mt-2 max-h-56 w-full overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-900 p-1 shadow-xl" role="listbox">
            {matchingExercises.length ? matchingExercises.map((exercise) => (
              <button
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-zinc-100 hover:bg-zinc-800"
                key={exercise.id}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => { setQuery(exercise.name); setSelectedExerciseId(exercise.id); setIsOpen(false); }}
                aria-selected={selectedExerciseId === exercise.id}
                role="option"
                type="button"
              >
                {exercise.name}
              </button>
            )) : <p className="px-3 py-2.5 text-sm text-zinc-500">No matching exercises</p>}
          </div>
        )}
      </div>
      <div className="mt-3 flex gap-2">
        <p className="flex-1 self-center text-sm text-zinc-500">{selectedExerciseId ? "Exercise selected" : "Choose a result above"}</p>
        <button className="rounded-xl bg-zinc-100 px-4 py-3 text-sm font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40" disabled={!selectedExerciseId} type="submit">Add</button>
      </div>
    </form>
  );
}
