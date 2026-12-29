import { formatLb } from "@/lib/units";
import type { Movement, WorkingSet } from "@/lib/training";
export function SetList({ sets, mode }: { sets: WorkingSet[]; mode: Movement }) {
  return (
    <table className="set-table">
      <thead>
        <tr>
          <th>Set</th>
          <th>{mode.bodyweight ? "Added" : "Weight"}</th>
          <th>
            {mode.timed ? "Sec" : "Reps"}
            {mode.side ? " / " + mode.side : ""}
          </th>
          <th>RIR</th>
        </tr>
      </thead>
      <tbody>
        {sets.map((set) => (
          <tr key={set.id}>
            <td>{set.set_number}</td>
            <td>{formatLb(set.load_kg)}</td>
            <td>{set.reps}</td>
            <td>{set.rir ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
