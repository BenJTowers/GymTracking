import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, LogOut, Play, ArrowUpRight, ArrowDownRight, Dumbbell } from "lucide-react";
import { activeSession } from "@/lib/data";
import { signOut } from "@/app/dashboard/actions";
import { Elapsed, Form, Sheet, Submit } from "./controls";
import { Navigation } from "./navigation";

export function Brand() {
  return (
    <span className="brand">
      <svg width="33" height="33" viewBox="0 0 64 64" aria-hidden="true">
        <use href="/mark.svg#brand" />
      </svg>
      Gym Tracker
    </span>
  );
}
export async function Frame({ children, home = false }: { children: ReactNode; home?: boolean }) {
  const active = await activeSession();
  return (
    <div className="shell">
      <header className="bar">
        <div className="bar-in">
          <Link href="/dashboard" aria-label="Gym Tracker home">
            <Brand />
          </Link>
          <Navigation />
          <Sheet label="Account" title="Account" trigger={<LogOut />}>
            <Form action={signOut}>
              <Submit className="btn secondary full">
                <LogOut />
                Sign out on this device
              </Submit>
            </Form>
          </Sheet>
        </div>
      </header>
      <main className="page">
        {active && !home && (
          <Link href={"/workout/" + active.id} className="resume-strip">
            <Play size={16} fill="currentColor" />
            Resume {active.template_name_snapshot}
            <span className="ml-auto">
              <Elapsed from={active.started_at} />
            </span>
          </Link>
        )}
        {children}
      </main>
    </div>
  );
}
export function Back({ href, label, children }: { href: string; label: string; children?: ReactNode }) {
  return (
    <div className="between back">
      <Link className="link" href={href}>
        <ChevronLeft />
        {label}
      </Link>
      {children}
    </div>
  );
}
export function DayIcon({ name }: { name: string }) {
  const upper = name.startsWith("Upper"),
    lower = name.startsWith("Lower");
  const Icon = upper ? ArrowUpRight : lower ? ArrowDownRight : Dumbbell;
  return (
    <span aria-hidden="true" className={`day-icon ${lower ? "lower" : ""}`}>
      <Icon />
      {(upper || lower) && <b>{name.endsWith("B") ? "B" : "A"}</b>}
    </span>
  );
}
export function Empty({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      <p>{detail}</p>
      {children}
    </div>
  );
}
