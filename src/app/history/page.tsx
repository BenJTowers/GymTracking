import Link from "next/link";
import { Search, ChevronRight, X } from "lucide-react";
import { session } from "@/lib/data";
import { dateText } from "@/lib/session";
import { records, type RecordRow } from "@/lib/reports";
import { Records } from "@/components/records";
import { Frame, Empty } from "@/components/frame";
export const metadata = { title: "History" };
export default async function History({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; before?: string }>;
}) {
  const params = await searchParams;
  const q = String(params.q ?? "")
    .trim()
    .slice(0, 80);
  const before = params.before && Number.isFinite(Date.parse(params.before)) ? params.before : undefined;
  const [{ zone }, rows] = await Promise.all([session(), records(26, before, q)]);
  const groups = new Map<string, RecordRow[]>();
  for (const row of rows.slice(0, 25)) {
    const key = dateText(row.date, zone, { month: "long", year: "numeric" });
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return (
    <Frame>
      <div className="reading">
        <h1 className="page-title">History</h1>
        {Boolean(rows.length || q || before) && (
          <form action="/history" className="input-wrap">
            <Search />
            <input
              aria-label="Search by workout name"
              name="q"
              type="search"
              placeholder="Search workouts"
              maxLength={80}
              defaultValue={q}
              enterKeyHint="search"
            />
            {q || before ? (
              <Link href="/history" className="icon-btn" aria-label="Clear filter">
                <X />
              </Link>
            ) : null}
          </form>
        )}
        {before && (
          <Link className="link" href={"/history?q=" + encodeURIComponent(q)}>
            Latest workouts
          </Link>
        )}
        {[...groups].map(([date, list]) => (
          <section className="mt-6" key={date}>
            <h2 className="mb-3">{date}</h2>
            <Records rows={list} zone={zone} />
          </section>
        ))}
        {!rows.length && (
          <div className="panel mt-4">
            <Empty
              title={q || before ? "No matches" : "Your log starts here"}
              detail={
                q || before
                  ? "Try a different workout name."
                  : "Once you finish a workout, review your sets and notes here."
              }
            >
              {!q && !before && (
                <Link className="btn primary mt-5" href="/workout/start">
                  Go to training
                  <ChevronRight />
                </Link>
              )}
            </Empty>
          </div>
        )}
        {rows.length > 25 && (
          <Link
            className="link mt-3"
            href={"/history?" + new URLSearchParams({ q, before: rows[24].date })}
          >
            Older workouts <ChevronRight />
          </Link>
        )}
      </div>
    </Frame>
  );
}
