"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  LoaderCircle,
  Minus,
  Plus,
  Pencil,
  Timer,
  X,
  ChevronLeft,
} from "lucide-react";
import { useMutation } from "@/components/controls";
import { RestTimer } from "@/components/rest-timer";
import { needsRest } from "@/lib/rest";
import { quantity, nextSlot, type Slot, type Workout } from "@/lib/session";
import { exerciseName, movement, targetLabel, progression, type WorkingSet } from "@/lib/training";
import { formatLb, poundsForInput } from "@/lib/units";
import { logSet } from "./actions";

function NumberField({
  title,
  name,
  initial,
  min,
  max,
  delta,
}: {
  title: string;
  name: string;
  initial: string;
  min: number;
  max: number;
  delta: number;
}) {
  const [value, set] = useState(initial);
  const count = name === "reps" || name === "seconds";
  function step(direction: number) {
    const start = value ? Number(value) : 0;
    const n = Math.min(max, Math.max(min, start + delta * direction));
    set(String(+n.toFixed(2)));
  }
  return (
    <div className="stepper">
      <label htmlFor={"field-" + name}>{title}</label>
      <input
        id={"field-" + name}
        type="number"
        name={name}
        inputMode={count ? "numeric" : "decimal"}
        min={min}
        max={max}
        step={count ? 1 : name === "rir" ? 0.1 : "any"}
        required={name !== "rir"}
        value={value}
        placeholder="—"
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => set(e.target.value)}
      />
      <div>
        <button type="button" aria-label={"Decrease " + title + " by " + delta} onClick={() => step(-1)}>
          <Minus />
        </button>
        <button type="button" aria-label={"Increase " + title + " by " + delta} onClick={() => step(1)}>
          <Plus />
        </button>
      </div>
    </div>
  );
}
export function Entry({
  current,
  slot,
  previous,
  previousDate,
  previousId,
  failed,
}: {
  current: Workout;
  slot: Slot;
  previous: WorkingSet[];
  previousDate?: string;
  previousId?: string;
  failed: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [editing, setEditing] = useState("");
  const { run, error, setError, pending } = useMutation(logSet);
  const sets = slot.sets,
    last = sets.at(-1),
    edit = sets.find((s) => s.id === editing);
  const other = previous[sets.length] ?? previous.at(-1);
  const weight = edit ?? last ?? other;
  const count = edit ?? other ?? last;
  const name = exerciseName(slot.exercises?.name);
  const mode = movement(name, slot.target_text);
  const complete = sets.length >= (slot.target_sets ?? 1);
  const next = nextSlot(current.workout_exercises, slot.id);
  const path = "/workout/" + current.id;
  const advice = progression(slot, mode, complete ? sets : previous);
  const unit = mode.timed ? "sec" : "reps";
  const title = mode.timed ? "Seconds" : "Reps";
  const rest = last && needsRest(sets.length, slot.target_sets);
  function changeEdit(id: string) {
    setEditing(id);
    setError("");
    formRef.current?.scrollIntoView({ block: "nearest" });
  }
  return (
    <main className="narrow logging">
      <div className="between back">
        <Link className="link" href={path}>
          <ChevronLeft />
          {current.template_name_snapshot}
        </Link>
        <span className="timer-pill">
          <Timer />
          {mode.rest}s rest
        </span>
      </div>
      <h1>{name}</h1>
      <div className="between prescription">
        <p>{targetLabel(slot, mode)}</p>
        <span className={complete ? "accent" : ""}>
          {slot.target_sets
            ? sets.length + " / " + quantity(slot.target_sets, "set")
            : quantity(sets.length, "set")}
        </span>
      </div>
      {mode.side && (
        <p className="small muted mb-3">
          Enter {unit} per {mode.side}. Log both sides as one set.
        </p>
      )}
      {slot.notes && <p className="cue">{slot.notes}</p>}
      {slot.status === "skipped" ? (
        <Link className="btn secondary" href={path}>
          Restore exercise in workout
        </Link>
      ) : (
        <>
          <form
            ref={formRef}
            className="panel entry"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              data.set("workoutId", current.id);
              data.set("workoutExerciseId", slot.id);
              data.set("expected", String(sets.length));
              if (edit) data.set("setId", edit.id);
              run(data, () => {
                setEditing("");
                (document.activeElement as HTMLElement)?.blur();
              });
            }}
          >
            <div className="between entry-head">
              <strong>
                {edit
                  ? "Edit set " + edit.set_number
                  : complete
                    ? "Extra set"
                    : "Set " + ((last?.set_number ?? 0) + 1)}
              </strong>
              {edit ? (
                <button className="link small" type="button" onClick={() => changeEdit("")}>
                  <X /> Cancel
                </button>
              ) : mode.bodyweight ? (
                <span className="small muted">0 lb = bodyweight</span>
              ) : (
                <span className="small muted">RIR optional</span>
              )}
            </div>
            <div className="inputs" key={edit ? "edit-" + edit.id : (last?.id ?? "start")}>
              <NumberField
                title={mode.bodyweight ? "Added (lb)" : "Weight (lb)"}
                name="loadLb"
                min={0}
                max={22046}
                initial={weight ? String(+poundsForInput(weight.load_kg)) : mode.bodyweight ? "0" : ""}
                delta={5}
              />
              <NumberField
                title={title}
                name={mode.timed ? "seconds" : "reps"}
                min={1}
                max={32767}
                initial={count ? String(count.reps) : ""}
                delta={mode.timed ? 5 : 1}
              />
              <NumberField
                title="RIR"
                name="rir"
                min={0}
                max={10}
                initial={String(weight?.rir ?? "")}
                delta={0.5}
              />
            </div>
            {error && (
              <p role="alert" className="alert">
                {error}
              </p>
            )}
            <button className="btn primary full" type="submit" disabled={pending} aria-busy={pending}>
              {pending ? <LoaderCircle className="spin" /> : <Check />}
              {edit ? "Save changes" : "Log set"}
            </button>
          </form>
          {rest ? (
            <RestTimer
              key={last.id}
              exerciseId={slot.id}
              setId={last.id}
              startedAt={last.created_at}
              seconds={mode.rest}
            />
          ) : (
            <div className="rest-space">
              {complete ? (
                <Link className="btn secondary full" href={next ? path + "/exercise/" + next.id : path}>
                  {next ? "Next exercise" : "Back to workout"}
                  <ArrowRight />
                </Link>
              ) : (
                <span className="muted small">
                  {mode.bodyweight ? "RIR is optional. " : null}
                  {(slot.target_sets ?? 0) > 1
                    ? "Rest begins after the first set."
                    : "Log at your own pace."}
                </span>
              )}
            </div>
          )}
        </>
      )}
      <section className="comparison">
        <div className="between">
          <h2>Set history</h2>
          {previousDate && (
            <Link className="link small" href={"/history/" + previousId}>
              {previousDate} <ArrowRight />
            </Link>
          )}
        </div>
        {failed && <p className="alert">Couldn’t load previous sets. You can still log today.</p>}
        <table className="compare">
          <thead>
            <tr>
              <th>Set</th>
              <th>Previous</th>
              <th>Today</th>
              <th>
                <span className="sr-only">Edit</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {Array.from(
              { length: Math.max(1, sets.length, previous.length, Math.min(slot.target_sets ?? 0, 12)) },
              (_, i) => {
                const s = sets[i],
                  p = previous[i];
                function value(row: WorkingSet) {
                  return (
                    <>
                      {formatLb(row.load_kg)} × {row.reps}
                      {mode.timed ? "s" : ""}
                      {row.rir !== null && <small>{row.rir} RIR</small>}
                    </>
                  );
                }
                return (
                  <tr key={i} className={s ? "logged" : i === sets.length ? "current" : ""}>
                    <td>{s?.set_number ?? i + 1}</td>
                    <td>{p ? value(p) : "—"}</td>
                    <td>{s ? value(s) : "—"}</td>
                    <td>
                      {s && (
                        <button
                          type="button"
                          disabled={pending}
                          className="icon-btn"
                          aria-label={"Edit set " + s.set_number}
                          onClick={() => changeEdit(s.id)}
                        >
                          <Pencil />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              },
            )}
          </tbody>
        </table>
        {advice && <p className="cue">{advice}</p>}
      </section>
      {next && !complete && (
        <Link className="link next-link" href={path + "/exercise/" + next.id}>
          Next · {exerciseName(next.exercises?.name)} <ArrowRight />
        </Link>
      )}
    </main>
  );
}
