import { Clock3, Scale } from "lucide-react";
import { session, workout, checked } from "@/lib/data";
import { Frame, Back } from "@/components/frame";
import { Confirm } from "@/components/controls";
import { SetList } from "@/components/set-list";
import { quantity, duration, dateText, summary } from "@/lib/session";
import { movement, targetLabel } from "@/lib/training";
import { formatLb } from "@/lib/units";
import { deleteWorkout } from "./actions";
export const metadata = { title: "Workout details" };
export default async function Detail({ params }: { params: Promise<{ workoutId: string }> }) {
  const { workoutId } = await params;
  const { db, userId, zone } = await session();
  const row = await workout(workoutId, true);
  const body = checked(
    await db
      .from("bodyweight_entries")
      .select("weight_kg")
      .eq("user_id", userId)
      .eq("workout_id", workoutId)
      .maybeSingle(),
  );
  const stats = summary(row.workout_exercises);
  return (
    <Frame>
      <div className="reading">
        <Back href="/history" label="History" />
        <h1>{row.template_name_snapshot}</h1>
        <p className="muted mt-2">
          {dateText(row.completed_at!, zone, { dateStyle: "long", timeStyle: "short" })}
        </p>
        <div className="meta mt-3">
          <Clock3 />
          {duration(row.started_at, row.completed_at!)} · {quantity(stats.trained, "exercise")} ·{" "}
          {quantity(stats.logged, "set")}
        </div>
        {(body || row.notes) && (
          <div className="panel inset mt-4">
            {body && (
              <div className="meta">
                <Scale />
                Bodyweight <strong>{formatLb(body.weight_kg)}</strong>
              </div>
            )}
            {row.notes && <p className="whitespace-pre-wrap mt-2">{row.notes}</p>}
          </div>
        )}
        <div className="stack mt-6">
          {row.workout_exercises.map((s) => {
            const label = s.exercises?.name ?? "Exercise",
              mode = movement(label, s.target_text);
            return (
              <section className="panel inset" key={s.id}>
                <h2>{label}</h2>
                <p className="muted small mt-1">
                  {targetLabel(s, mode)}
                  {s.status === "skipped" ? " · Skipped" : ""}
                </p>
                {s.sets.length ? (
                  <SetList sets={s.sets} mode={mode} />
                ) : (
                  s.status !== "skipped" && <p className="muted small mt-3">No working sets</p>
                )}
              </section>
            );
          })}
        </div>
        <Confirm
          label="Delete workout"
          title="Delete this workout?"
          detail="This permanently removes the workout and its sets. Any recorded bodyweight will remain in Analytics."
          className="link danger mt-5"
          action={deleteWorkout}
          fields={{ workoutId }}
        />
      </div>
    </Frame>
  );
}
