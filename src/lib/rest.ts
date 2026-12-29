export type Rest = { duration: number; remaining: number; started: number | null };
export type RestAction = "pause" | "resume" | "restart" | "skip" | number;

export function needsRest(completed: number, target: number | null) {
  return completed > 0 && target !== null && completed < target;
}

export function remaining(rest: Rest, now: number) {
  const elapsed = rest.started === null ? 0 : Math.max(0, now - rest.started);
  return Math.max(0, rest.remaining - elapsed);
}

// Use wall time so locking the phone or switching apps cannot extend a break.
export function changeRest(rest: Rest, action: RestAction, now: number): Rest {
  const left = remaining(rest, now);
  if (action === "skip") return { ...rest, remaining: 0, started: null };
  if (action === "restart") return { ...rest, remaining: rest.duration, started: now };
  if (action === "pause") return { ...rest, remaining: left, started: null };
  if (action === "resume") return { ...rest, remaining: left, started: now };
  const duration = Math.max(1000, rest.duration + action * 1000);
  return {
    duration,
    remaining: Math.max(0, left + duration - rest.duration),
    started: left > 0 && rest.started === null ? null : now,
  };
}
