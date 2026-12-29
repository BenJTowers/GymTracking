import { ArrowUpRight, ChevronsUpDown, Activity } from "lucide-react";
import Link from "next/link";
import { catalog, session } from "@/lib/data";
import { featured } from "@/lib/reports";
import { Chart } from "./chart";
import { Picker } from "./picker";
import { setFeaturedExercise } from "@/app/analytics/actions";

export async function Featured({ edit = false }: { edit?: boolean }) {
  const [{ zone }, report, options] = await Promise.all([session(), featured(), catalog()]);
  const { exercise, points, metric, label } = report;
  return (
    <section className="panel inset">
      <div className="between gap-2">
        <span className="eyebrow">
          <Activity />
          Featured exercise
        </span>
        {edit ? (
          <Picker
            title="Featured exercise"
            action={setFeaturedExercise}
            exercises={options}
            name="exerciseId"
            trigger={
              <>
                Change <ChevronsUpDown />
              </>
            }
            selected={exercise?.id}
          />
        ) : (
          <Link className="link small" href="/analytics">
            Analytics <ArrowUpRight />
          </Link>
        )}
      </div>
      <h2>{exercise?.name ?? "Select an exercise"}</h2>
      <p className="muted small mt-1">{label}</p>
      <Chart
        key={exercise?.id}
        points={points}
        metric={metric}
        zone={zone}
        empty={`Complete a workout with ${exercise?.name ?? "your featured exercise"} to see your progress.`}
      />
    </section>
  );
}
