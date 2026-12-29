export type Target = {
  target_sets: number | null;
  target_reps_min: number | null;
  target_reps_max: number | null;
  target_text: string | null;
};

export type WorkingSet = {
  id: string;
  set_number: number;
  load_kg: number;
  reps: number;
  rir: number | null;
};

const days = ["Upper A", "Lower A", "Upper B", "Lower B"];

export function programOrder(a: { name: string }, b: { name: string }) {
  const index = (name: string) => (days.includes(name) ? days.indexOf(name) : days.length);
  return index(a.name) - index(b.name);
}

export function exerciseName(name?: string | null) {
  return name?.trim().toLowerCase() === "seated/bent-knee calf raise"
    ? "Bent-Knee Calf Raise"
    : name || "Exercise";
}

const longRest = [
  "Bench Press",
  "Shoulder Press",
  "Hack Squat",
  "Leg Press",
  "Hip Thrust",
  "Pull-ups",
  "Chest-Supported Row",
];
const mediumRest = [
  "Incline Chest Press",
  "Chest Press",
  "Lat Pulldown",
  "Seated Hamstring Curl",
  "Leg Extension",
];
const perLeg = [
  "ATG Split Squat",
  "Single-Leg Romanian Deadlift",
  "Rear-Foot-Elevated Split Squat",
  "Controlled Step-Down",
];

function matches(names: string[], name: string) {
  return names.some((candidate) => candidate.toLowerCase() === name.trim().toLowerCase());
}

// The existing RPC accepts a positive integer count. A timed movement uses
// whole seconds for that count throughout logging, history and analytics.
export function movement(name: string, text?: string | null) {
  const timed =
    matches(["Copenhagen Plank", "Pogo Hops"], name) || /\b(?:s|sec(?:ond)?s?)\b/i.test(text ?? "");
  const side =
    matches(["Copenhagen Plank"], name) || /\bside\b/i.test(text ?? "")
      ? "side"
      : matches(perLeg, name) || /\bleg\b/i.test(text ?? "")
        ? "leg"
        : null;
  const bodyweight =
    timed ||
    matches(
      [
        "Pull-ups",
        "ATG Split Squat",
        "Single-Leg Romanian Deadlift",
        "Controlled Step-Down",
        "Nordic Hamstring Curl",
      ],
      name,
    );
  const rest = matches(longRest, name) ? 180 : matches(mediumRest, name) ? 120 : 90;
  return { timed, side, bodyweight, rest };
}

// Manual additions have no snapshot to copy. Give the substitute and
// timed holds sensible targets, leaving other one-off additions open.
export function additionTarget(name: string) {
  if (matches(["Leg Press", "Hack Squat"], name)) {
    return { target_sets: 3, target_reps_min: 6, target_reps_max: 10 };
  }
  if (matches(["Copenhagen Plank"], name)) {
    return { target_sets: 2, target_reps_min: 20, target_reps_max: 30, target_text: "20–30 sec / side" };
  }
  if (matches(["Pogo Hops"], name)) {
    return { target_sets: 3, target_reps_min: 15, target_reps_max: 25, target_text: "15–25 sec" };
  }
  return null;
}

export type Movement = ReturnType<typeof movement>;

export function targetLabel(target: Target, mode: Movement) {
  const { target_sets: sets, target_reps_min: low, target_reps_max: high, target_text: text } = target;
  if (text && /^\s*\d+\s*[×x]/i.test(text)) return text;
  const prefix = sets ? `${sets} × ` : "";
  if (text) return prefix + text;
  if (!low || !high) return sets ? `${sets} sets` : "No set target";
  const range = low === high ? String(low) : `${low}–${high}`;
  return prefix + range + (mode.timed ? " sec" : "") + (mode.side ? ` / ${mode.side}` : "");
}

export function progression(
  target: Target,
  mode: Movement,
  working: Pick<WorkingSet, "reps" | "load_kg">[],
) {
  const { target_sets: sets, target_reps_min: low, target_reps_max: high } = target;
  if (!sets || !low || !high) return null;
  const unit = mode.timed ? "seconds" : "reps";
  const prescribed = working.slice(0, sets);
  if (prescribed.length === sets && prescribed.every((set) => set.reps >= high)) {
    const sameLoad = prescribed.every((set) => set.load_kg === prescribed[0].load_kg);
    if (mode.timed)
      return "With steady form, try a longer hold or add weight and restart at the low end.";
    if (!sameLoad) return "You used different loads. Try matching them before adding weight.";
    const change =
      mode.bodyweight && !prescribed[0].load_kg
        ? "try adding external weight"
        : "consider a small weight increase";
    return `If form was solid, ${change} and return to about ${low} reps.`;
  }
  return `Build toward ${high} ${unit}${mode.side ? " per " + mode.side : ""} on each set before adding load.`;
}

export function readSet(form: FormData) {
  const load = String(form.get("loadLb") ?? "").trim();
  const count = String(form.get("seconds") ?? form.get("reps") ?? "").trim();
  const effort = String(form.get("rir") ?? "").trim();
  const loadLb = Number(load);
  const reps = Number(count);
  const rir = effort === "" ? null : Number(effort);
  if (
    !load ||
    !Number.isFinite(loadLb) ||
    loadLb < 0 ||
    loadLb > 22046 ||
    reps > 32767 ||
    !Number.isSafeInteger(reps) ||
    reps < 1 ||
    (rir !== null && (!Number.isFinite(rir) || rir < 0 || rir > 10 || !Number.isInteger(rir * 10)))
  )
    return null;
  return { loadLb, reps, rir };
}
