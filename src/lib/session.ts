import type { Target, WorkingSet } from "./training";

export type LoggedSet = WorkingSet & { created_at: string };
export type Slot = Target & {
  id: string;
  exercise_id: string;
  position: number;
  status: string;
  notes?: string | null;
  exercises: { name: string } | null;
  sets: LoggedSet[];
};
export type Workout = {
  id: string;
  template_name_snapshot: string;
  started_at: string;
  status: string;
  completed_at: string | null;
  notes: string | null;
  workout_exercises: Slot[];
};
export type Option = { id: string; name: string };
export type PlanSlot = Target & {
  id: string;
  position: number;
  exercise_id: string;
  notes: string | null;
  exercises: { name: string } | null;
};
export type Plan = {
  id: string;
  name: string;
  description: string | null;
  workout_template_exercises: PlanSlot[];
};

export function isId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
}
export function destination(path: string) {
  return /^\/(?:dashboard|analytics|history(?:\/[a-f0-9-]+)?|settings\/templates(?:\/[a-f0-9-]+)?|workout\/(?:start|[a-f0-9-]+(?:\/exercise\/[a-f0-9-]+)?))$/i.test(
    path,
  )
    ? path
    : "/dashboard";
}
export function stateOf(slot: Pick<Slot, "status" | "target_sets" | "sets">) {
  if (slot.status === "skipped") return "skipped";
  if (!slot.sets.length) return "upcoming";
  return slot.sets.length >= (slot.target_sets ?? 1) ? "complete" : "partial";
}
export function summary(slots: Slot[]) {
  let done = 0,
    skipped = 0,
    logged = 0,
    target = 0,
    progress = 0,
    trained = 0;
  for (const s of slots) {
    const state = stateOf(s);
    if (state === "complete") done++;
    if (state === "skipped") skipped++;
    if (s.sets.length) trained++;
    logged += s.sets.length;
    if (state === "skipped") continue;
    target += s.target_sets ?? 1;
    progress += Math.min(s.sets.length, s.target_sets ?? 1);
  }
  return { done, skipped, logged, trained, target, progress, unfinished: slots.length - done - skipped };
}
export function nextSlot(slots: Slot[], current?: string) {
  const index = slots.findIndex((s) => s.id === current);
  const ordered = index < 0 ? slots : slots.slice(index + 1).concat(slots.slice(0, index));
  return ordered.find((s) => stateOf(s) === "upcoming" || stateOf(s) === "partial");
}
export function quantity(value: number, unit: string) {
  return value + " " + unit + (value === 1 ? "" : "s");
}
export function duration(from: string, to: string) {
  const minutes = Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 60000));
  return minutes < 1
    ? "<1 min"
    : minutes < 60
      ? `${minutes} min`
      : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
export function clockText(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const parts = [Math.floor(total / 60) % 60, total % 60];
  if (total >= 3600) parts.unshift(Math.floor(total / 3600));
  return parts.map((t) => String(t).padStart(2, "0")).join(":");
}
export function timezone(candidate?: string | null) {
  if (candidate && candidate.length <= 64) {
    try {
      return new Intl.DateTimeFormat("en", { timeZone: candidate }).resolvedOptions().timeZone;
    } catch {}
  }
  return "UTC";
}
export function dayKey(iso: string, zone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: zone,
  }).formatToParts(new Date(iso));
  return ["year", "month", "day"].map((type) => parts.find((p) => p.type === type)?.value).join("-");
}
export function periods(now: string, zone: string) {
  const today = dayKey(now, zone);
  const monday = new Date(today + "T00:00:00Z");
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const week = monday.toISOString().slice(0, 10),
    month = today.slice(0, 8) + "01";
  // Fetch a day of overlap, then compare local calendar dates (also across DST).
  const since = new Date(Date.parse(week < month ? week : month) - 86400000).toISOString();
  return { week, month, today, since };
}
export function dateText(
  iso: string,
  zone: string,
  format: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" },
) {
  return new Date(iso).toLocaleString("en-US", { ...format, timeZone: zone });
}
export function positive(value: FormDataEntryValue | null) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 32767 ? n : null;
}
export function bodyweight(value: string) {
  if (!value.trim()) return null;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0.1 && num <= 2204.6 ? num : false;
}
