import { Frame, Empty } from "@/components/frame";
import { Plans } from "@/components/plans";
import { plans } from "@/lib/data";
export const metadata = { title: "Templates" };
export default async function Templates() {
  const list = await plans();
  return (
    <Frame>
      <h1>Templates</h1>
      <p className="muted mt-2 mb-6">Edits apply to future workouts only.</p>
      {list.length ? (
        <Plans list={list} />
      ) : (
        <Empty title="No active templates" detail="All templates are archived." />
      )}
    </Frame>
  );
}
