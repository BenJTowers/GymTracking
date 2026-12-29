import { notFound } from "next/navigation";
import { ChevronDown, ChevronUp, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { quantity } from "@/lib/session";
import { plans, catalog } from "@/lib/data";
import { Frame, Back } from "@/components/frame";
import { Confirm, Form, Sheet, Submit } from "@/components/controls";
import { Picker } from "@/components/picker";
import { exerciseName, movement, targetLabel } from "@/lib/training";
import { changeTemplate } from "../actions";
export const metadata = { title: "Edit template" };
export default async function Edit({ params }: { params: Promise<{ templateId: string }> }) {
  const { templateId } = await params;
  const [[template], options] = await Promise.all([plans(templateId), catalog()]);
  if (!template) notFound();
  const slots = template.workout_template_exercises;
  const items = options.filter((o) => !slots.some((s) => s.exercise_id === o.id));
  return (
    <Frame>
      <div className="reading">
        <Back href="/settings/templates" label="Templates" />
        <div className="between">
          <h1>{template.name}</h1>
          <Sheet title="Edit template" label="Edit template details" trigger={<Pencil />}>
            <Form className="stack" action={changeTemplate} fields={{ templateId, change: "details" }}>
              <label>
                Name
                <input name="name" maxLength={80} required defaultValue={template.name} />
              </label>
              <label>
                Description
                <textarea
                  rows={3}
                  name="description"
                  maxLength={240}
                  defaultValue={template.description ?? ""}
                />
              </label>
              <Submit>Save details</Submit>
            </Form>
          </Sheet>
        </div>
        <p className="muted mt-1">{template.description}</p>
        <p className="cue">Changes apply to future workouts only.</p>
        <div className="section-heading">
          <h2>{quantity(slots.length, "exercise")}</h2>
          <span className="muted small">
            {quantity(
              slots.reduce((v, s) => v + (s.target_sets ?? 0), 0),
              "working set",
            )}
          </span>
        </div>
        <div className="panel list mb-4">
          {slots.map((s, i) => {
            const name = exerciseName(s.exercises?.name),
              mode = movement(name, s.target_text);
            const fields = { templateId, item: s.id };
            return (
              <div key={s.id} className="edit-row">
                <Sheet
                  title={name}
                  className="target-trigger"
                  label={"Edit " + name}
                  trigger={
                    <>
                      <div>
                        <strong>{name}</strong>
                        <p className="muted small mt-1">
                          {targetLabel(s, mode)} · {mode.rest}s rest
                        </p>
                      </div>
                      <ChevronRight />
                    </>
                  }
                >
                  <Form className="stack" action={changeTemplate} fields={{ ...fields, change: "edit" }}>
                    <div className="grid grid-cols-3 gap-2">
                      <label>
                        Sets
                        <input
                          type="number"
                          inputMode="numeric"
                          name="sets"
                          required
                          min={1}
                          max={32767}
                          defaultValue={s.target_sets ?? ""}
                        />
                      </label>
                      <label>
                        Min {mode.timed ? "sec" : "reps"}
                        <input
                          type="number"
                          inputMode="numeric"
                          name="low"
                          required
                          min={1}
                          max={32767}
                          defaultValue={s.target_reps_min ?? ""}
                        />
                      </label>
                      <label>
                        Max {mode.timed ? "sec" : "reps"}
                        <input
                          type="number"
                          inputMode="numeric"
                          name="high"
                          required
                          min={1}
                          max={32767}
                          defaultValue={s.target_reps_max ?? ""}
                        />
                      </label>
                    </div>
                    <label>
                      Custom target <span>Optional</span>
                      <input name="text" maxLength={120} defaultValue={s.target_text ?? ""} />
                    </label>
                    <label>
                      Training notes <span>Optional</span>
                      <textarea rows={2} maxLength={500} name="notes" defaultValue={s.notes ?? ""} />
                    </label>
                    <Submit>Save exercise</Submit>
                  </Form>
                </Sheet>
                <Form action={changeTemplate} className="reorder" fields={fields}>
                  <Submit
                    className="icon-btn"
                    name="change"
                    value="up"
                    disabled={!i}
                    aria-label={"Move " + name + " up"}
                  >
                    <ChevronUp />
                  </Submit>
                  <Submit
                    className="icon-btn"
                    name="change"
                    value="down"
                    disabled={i === slots.length - 1}
                    aria-label={"Move " + name + " down"}
                  >
                    <ChevronDown />
                  </Submit>
                </Form>
                <Confirm
                  title={"Remove " + name + "?"}
                  label={"Remove " + name}
                  detail="This removes the exercise from future sessions of this template. Your history stays intact."
                  action={changeTemplate}
                  fields={{ ...fields, change: "remove" }}
                  className="icon-btn"
                >
                  <Trash2 />
                </Confirm>
              </div>
            );
          })}
        </div>
        <Picker exercises={items} fields={{ templateId, change: "add" }} action={changeTemplate} />
        <Confirm
          label="Archive template"
          title={"Archive " + template.name + "?"}
          detail="This hides the template from the workout list. Existing workouts stay intact. Restoring it requires database access."
          action={changeTemplate}
          fields={{ templateId, change: "archive" }}
          className="link danger mt-5"
        />
      </div>
    </Frame>
  );
}
