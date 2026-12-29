import { redirect } from "next/navigation";
import { activeSession, plans } from "@/lib/data";
import { Back, Empty } from "@/components/frame";
import { Plans } from "@/components/plans";
export const metadata = { title: "Choose workout" };
export default async function StartPage() {
  const [active, list] = await Promise.all([activeSession(), plans()]);
  if (active) redirect("/workout/" + active.id);
  return (
    <main className="page focused">
      <Back href="/dashboard" label="Home" />
      <h1 className="page-title">Choose workout</h1>
      {list.length ? (
        <Plans list={list} start />
      ) : (
        <Empty title="No active templates" detail="Check your workout templates to get started." />
      )}
    </main>
  );
}
