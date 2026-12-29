import Link from "next/link";
import { ArrowRight, Play, Clock3, CalendarDays, Plus } from "lucide-react";
import { Frame, Empty } from "@/components/frame";
import { Elapsed } from "@/components/controls";
import { Featured } from "@/components/dashboard-analytics";
import { Records } from "@/components/records";
import { dateText } from "@/lib/session";
import { activeSession, session } from "@/lib/data";
import { records, weekly } from "@/lib/reports";

export const metadata = { title: "Home" };
export default async function Dashboard() {
  const [active, stats, recent, { zone }] = await Promise.all([
    activeSession(),
    weekly(),
    records(3),
    session(),
  ]);
  return (
    <Frame home>
      <div className="home-grid">
        <div className="home-top">
          <section className="hero panel">
            <div className="hero-art" aria-hidden="true" />
            <p className="eyebrow">
              {active ? (
                <>
                  <i className="live-dot" />
                  In progress
                </>
              ) : (
                dateText(new Date().toISOString(), zone, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })
              )}
            </p>
            <h1>{active ? active.template_name_snapshot : "Ready to train?"}</h1>
            {active && (
              <div className="meta">
                <Clock3 />
                <Elapsed from={active.started_at} /> elapsed
              </div>
            )}
            <Link className="btn primary" href={active ? "/workout/" + active.id : "/workout/start"}>
              {active ? <Play fill="currentColor" /> : <Plus />}
              {active ? "Resume workout" : "Start workout"}
            </Link>
          </section>
          <section className="panel stats">
            <div className="eyebrow">
              <CalendarDays />
              This week
            </div>
            <div className="values">
              {[
                [stats.sessions, "Workouts"],
                [stats.sets, "Sets"],
                [stats.minutes, "Minutes"],
              ].map(([n, label]) => (
                <div key={label}>
                  <strong>{n}</strong>
                  <p>{label}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
        <div className="home-recent">
          <div className="section-heading">
            <h2>Recent workouts</h2>
            <Link href="/history" className="link small">
              View all <ArrowRight />
            </Link>
          </div>
          {recent.length ? (
            <Records rows={recent} zone={zone} />
          ) : (
            <div className="panel">
              <Empty title="No workouts yet" detail="Finished sessions will appear here." />
            </div>
          )}
        </div>
        <div className="home-chart">
          <Featured />
        </div>
      </div>
    </Frame>
  );
}
