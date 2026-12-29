import { Scale, ChartColumn } from "lucide-react";
import { Frame, Empty } from "@/components/frame";
import { Featured } from "@/components/dashboard-analytics";
import { Chart } from "@/components/chart";
import { muscles, bodyTrend } from "@/lib/reports";
import { session } from "@/lib/data";
export const metadata = { title: "Analytics" };
export default async function Analytics() {
  const [{ zone }, rows, points] = await Promise.all([session(), muscles(), bodyTrend()]);
  const max = Math.max(1, ...rows.flatMap((x) => [x.week, x.month]));
  return (
    <Frame>
      <h1 className="page-title">Analytics</h1>
      <div className="split">
        <div className="stack">
          <Featured edit />
          <section className="panel inset">
            <div className="eyebrow mb-3">
              <Scale />
              Bodyweight
            </div>
            <Chart
              points={points}
              metric="weight"
              zone={zone}
              empty="Enter your weight when you finish a workout to start a trend."
            />
          </section>
        </div>
        <section className="panel inset">
          <div className="eyebrow mb-3">
            <ChartColumn />
            Training volume
          </div>
          <h2>Effective sets</h2>
          {rows.length ? (
            <table className="credits">
              <thead>
                <tr>
                  <th>Muscle</th>
                  <th>This week</th>
                  <th>This month</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.name}>
                    <th>{row.name}</th>
                    {[row.week, row.month].map((n, i) => (
                      <td key={i}>
                        {+n.toFixed(2)}
                        <div>
                          <i style={{ width: (100 * n) / max + "%" }} />
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty
              title="No sets this period"
              detail="Complete a workout to compare this week and month."
            />
          )}
          <details className="tip">
            <summary>How sets are counted</summary>
            <p>
              Each working set gives credit to the muscles involved. Supporting muscles can receive
              partial credit. Weeks begin Monday, and months start on the 1st.
            </p>
          </details>
        </section>
      </div>
    </Frame>
  );
}
