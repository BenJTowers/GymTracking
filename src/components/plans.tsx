import Link from "next/link";
import { ChevronRight, Play, List } from "lucide-react";
import { DayIcon } from "./frame";
import { Form, Sheet, Submit } from "./controls";
import { startWorkout } from "@/app/workout/start/actions";
import { exerciseName, movement, targetLabel } from "@/lib/training";
import { quantity, type Plan } from "@/lib/session";

export function Plans({ list, start = false }: { list: Plan[]; start?: boolean }) {
  return (
    <div className="plan-grid">
      {list.map((t) => {
        const slots = t.workout_template_exercises;
        const heading = (
          <div className="plan-title">
            <DayIcon name={t.name} />
            <div className="min-w-0 grow">
              <h2>{t.name}</h2>
              <div className="meta mt-1">
                {quantity(slots.length, "exercise")} ·{" "}
                {quantity(
                  slots.reduce((sum, e) => sum + (e.target_sets ?? 0), 0),
                  "set",
                )}
              </div>
            </div>
            {!start && <ChevronRight className="muted" />}
          </div>
        );
        const content = (
          <>
            {heading}
            {t.description && <p className="small muted mt-3">{t.description}</p>}
          </>
        );
        return start ? (
          <article className="panel inset plan" key={t.id}>
            {content}
            <div className="plan-actions">
              <Sheet
                trigger={
                  <>
                    <List />
                    Preview
                  </>
                }
                className="btn secondary"
                title={t.name}
              >
                <ol className="preview-list">
                  {slots.map((e) => {
                    const name = exerciseName(e.exercises?.name);
                    return (
                      <li key={e.id}>
                        <strong>{name}</strong>
                        <span>{targetLabel(e, movement(name, e.target_text))}</span>
                      </li>
                    );
                  })}
                </ol>
                <Form action={startWorkout} fields={{ templateId: t.id }}>
                  <Submit className="btn primary full" disabled={!slots.length}>
                    Start {t.name}
                  </Submit>
                </Form>
              </Sheet>
              <Form action={startWorkout} fields={{ templateId: t.id }}>
                <Submit
                  className="btn primary full"
                  aria-label={"Start " + t.name}
                  disabled={!slots.length}
                >
                  <Play size={16} fill="currentColor" />
                  Start
                </Submit>
              </Form>
            </div>
          </article>
        ) : (
          <Link key={t.id} className="panel inset plan" href={"/settings/templates/" + t.id}>
            {content}
          </Link>
        );
      })}
    </div>
  );
}
