import Link from "next/link";
import { ChevronRight, Clock3 } from "lucide-react";
import { quantity, dateText } from "@/lib/session";
import type { RecordRow } from "@/lib/reports";
import { DayIcon } from "./frame";

export function Records({ rows, zone }: { rows: RecordRow[]; zone: string }) {
  return (
    <div className="panel list">
      {rows.map((row) => (
        <Link key={row.id} className="row" href={"/history/" + row.id}>
          <DayIcon name={row.name} />
          <div className="grow min-w-0">
            <div className="between gap-2">
              <strong>{row.name}</strong>
              <span className="small muted shrink-0">
                {dateText(row.date, zone, { month: "short", day: "numeric" })}
              </span>
            </div>
            <div className="meta mt-1">
              <Clock3 />
              {row.duration}
              <span>·</span>
              {quantity(row.count, "exercise")}
              <span>·</span>
              {quantity(row.sets, "set")}
            </div>
          </div>
          <ChevronRight className="muted" />
        </Link>
      ))}
    </div>
  );
}
