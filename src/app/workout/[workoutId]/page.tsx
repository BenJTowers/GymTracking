import Link from "next/link";
import { Check, Ellipsis, Undo2, SkipForward, Clock3, Flag, ListChecks, ArrowRight } from "lucide-react";
import { workout, catalog } from "@/lib/data";
import { Back } from "@/components/frame";
import { Form, Sheet, Submit, Elapsed } from "@/components/controls";
import { Picker } from "@/components/picker";
import { exerciseName, movement, targetLabel } from "@/lib/training";
import { quantity, stateOf, summary, nextSlot } from "@/lib/session";
import { formatLb } from "@/lib/units";
import { adjustSession, finishWorkout } from "./actions";

export const metadata = { title: "Workout" };
export default async function ActiveWorkout({ params }: { params: Promise<{ workoutId: string }> }) {
  const { workoutId } = await params;
  const [current, options] = await Promise.all([workout(workoutId), catalog()]);
  const slots = current.workout_exercises,
    stats = summary(slots),
    next = nextSlot(slots);
  const name = current.template_name_snapshot;
  const remaining = options.filter((e) => !slots.some((s) => s.exercise_id === e.id));
  const ratio = stats.target ? stats.progress / stats.target : 0;
  const path = "/workout/" + workoutId;
  return (
    <main className="narrow training">
      <Back href="/dashboard" label="Home">
        <div className="timer-pill">
          <Clock3 />
          <Elapsed from={current.started_at} />
        </div>
      </Back>
      <div className="between">
        <h1>{name}</h1>
        <span className="small muted">
          {stats.done} of {slots.length} complete
        </span>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-label="Planned sets completed"
        aria-valuenow={Math.round(ratio * 100)}
      >
        <i style={{ width: 100 * ratio + "%" }} />
      </div>
      <div className="between meta">
        <span>
          {quantity(stats.logged, "set")} logged{stats.skipped ? ` · ${stats.skipped} skipped` : ""}
        </span>
        {!!stats.target && <span>{Math.round(ratio * 100)}%</span>}
      </div>
      {name === "Lower A" && <p className="cue">Aim for 1–3 RIR. Leg Press can replace Hack Squat.</p>}
      {name === "Lower B" && (
        <p className="cue">Keep 3–4 RIR on strength work. Move with control through each rep.</p>
      )}
      <div className="exercise-rows">
        {slots.map((s, i) => {
          const state = stateOf(s),
            up = next?.id === s.id,
            label = exerciseName(s.exercises?.name),
            mode = movement(label, s.target_text),
            last = s.sets.at(-1);
          const fields = { workoutId, item: s.id };
          const body = (
            <>
              <span className="ordinal">
                {state === "complete" ? (
                  <Check />
                ) : state === "skipped" ? (
                  <SkipForward />
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              <div className="grow min-w-0">
                <strong>{label}</strong>
                <div className="small muted">{targetLabel(s, mode)}</div>
                {last && (
                  <div className="latest">
                    Last · {formatLb(last.load_kg)} × {last.reps}
                    {mode.timed ? " sec" : ""}
                    {mode.side ? " / " + mode.side : ""}
                  </div>
                )}
              </div>
              <div className="count-col">
                {up && <span className="next-label">Next</span>}
                <span>
                  {state === "skipped" ? "Skipped" : s.sets.length + " / " + (s.target_sets ?? "–")}
                </span>
                <span className="sr-only">{state}</span>
              </div>
            </>
          );
          return (
            <div key={s.id} className={`slot panel ${state} ${up ? "up" : ""}`}>
              {state === "skipped" ? (
                <>
                  <div className="slot-main">{body}</div>
                  <Form action={adjustSession} fields={{ ...fields, change: "restore" }}>
                    <Submit className="icon-btn accent" aria-label={"Restore " + label}>
                      <Undo2 />
                    </Submit>
                  </Form>
                </>
              ) : (
                <>
                  <Link href={path + "/exercise/" + s.id} className="slot-main">
                    {body}
                  </Link>
                  <Sheet title={label} trigger={<Ellipsis />} label={"Options for " + label}>
                    <Form action={adjustSession} fields={{ ...fields, change: "target" }}>
                      <label htmlFor={s.id}>Sets for today</label>
                      <div className="flex gap-3">
                        <input
                          id={s.id}
                          name="sets"
                          type="number"
                          min={1}
                          max={32767}
                          inputMode="numeric"
                          required
                          defaultValue={s.target_sets ?? 3}
                        />
                        <Submit>Save target</Submit>
                      </div>
                    </Form>
                    <Form action={adjustSession} fields={{ ...fields, change: "skip" }} className="mt-4">
                      <Submit className="btn full secondary">
                        <SkipForward /> Skip exercise
                      </Submit>
                    </Form>
                  </Sheet>
                </>
              )}
            </div>
          );
        })}
      </div>
      <Picker action={adjustSession} fields={{ workoutId, change: "add" }} exercises={remaining} />
      {name === "Lower B" && (
        <section className="panel inset mt-4">
          <h2>Optional mobility finisher</h2>
          <p className="muted small mt-1">1–2 minutes each · No sets to log</p>
          <ul className="mobility">
            {[
              "Knee-to-wall ankle mobility",
              "90/90 hip transitions",
              "Adductor rock-backs",
              "Deep squat hold",
            ].map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </section>
      )}
      <footer className="training-dock">
        <div>
          {next && (
            <Link href={path + "/exercise/" + next.id} className="btn primary grow">
              Next exercise <ArrowRight />
            </Link>
          )}
          <Sheet
            trigger={
              <>
                <Flag />
                Finish
              </>
            }
            title="Finish workout?"
            className={next ? "btn secondary" : "btn primary full"}
          >
            <div className="between mb-4">
              <strong>{name}</strong>
              <span className="timer-pill">
                <Clock3 />
                <Elapsed from={current.started_at} />
              </span>
            </div>
            <p className="muted">
              {quantity(stats.trained, "exercise")} trained · {quantity(stats.logged, "working set")}
            </p>
            {(stats.unfinished > 0 || stats.skipped > 0) && (
              <p className="cue">
                {stats.unfinished} unfinished · {stats.skipped} skipped. Finishing now saves only what
                you logged.
              </p>
            )}
            <Form className="stack mt-5" action={finishWorkout} fields={{ workoutId, confirm: "yes" }}>
              <label>
                Notes <span>Optional</span>
                <textarea
                  name="notes"
                  rows={2}
                  maxLength={4000}
                  placeholder="How did the session feel?"
                />
              </label>
              <label>
                Bodyweight (lb) <span>Optional</span>
                <input
                  name="bodyweightLb"
                  type="number"
                  min="0.1"
                  max="2204.6"
                  step="0.1"
                  inputMode="decimal"
                  placeholder="0.0"
                />
              </label>
              <Submit className="btn primary full">
                <ListChecks />
                {stats.unfinished ? "Finish early & save" : "Save workout"}
              </Submit>
            </Form>
          </Sheet>
        </div>
      </footer>
    </main>
  );
}
