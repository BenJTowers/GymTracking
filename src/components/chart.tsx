"use client";
import { useId, useState } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import { dateText } from "@/lib/session";
import { formatLb } from "@/lib/units";
import type { Point } from "@/lib/stats";

export function Chart({
  points,
  metric,
  zone,
  empty,
}: {
  points: Point[];
  metric: string;
  zone: string;
  empty: string;
}) {
  const [cursor, setCursor] = useState<number | null>(null);
  const id = useId();
  if (!points.length)
    return (
      <div className="chart-empty">
        <ChartNoAxesCombined />
        <p>{empty}</p>
      </div>
    );
  const last = points.length - 1,
    index = Math.min(cursor ?? last, last);
  const shown = points[index],
    values = points.map((p) => p.value);
  const min = Math.min(...values),
    max = Math.max(...values);
  const unit = (n: number) =>
    metric === "weight" ? formatLb(n) : n + (metric === "seconds" ? " sec" : " reps");
  const coords = values.map((value, i) => ({
    x: last ? 6 + (i / last) * 308 : 160,
    y: max === min ? 49 : 88 - (78 * (value - min)) / (max - min),
  }));
  const selected = coords[index];
  const path = coords.map((p) => `${p.x},${p.y}`).join(" ");
  return (
    <div className="chart">
      <div className="between">
        <strong>{unit(shown.value)}</strong>
        <span className="muted small">{dateText(shown.date, zone)}</span>
      </div>
      <div className="plot">
        <svg viewBox="0 0 320 100" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="var(--accent)" stopOpacity=".17" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[10, 49, 88].map((y) => (
            <path key={y} d={`M6 ${y} H314`} stroke="var(--line)" strokeDasharray="3 4" />
          ))}
          {last > 0 && (
            <>
              <polygon points={`6,99 ${path} 314,99`} fill={`url(#${id})`} />
              <polyline
                points={path}
                stroke="var(--accent)"
                fill="none"
                strokeWidth="2.5"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </>
          )}
          <path
            d={`M${selected.x} ${selected.y} V99`}
            stroke="var(--accent)"
            strokeDasharray="2 3"
            opacity=".5"
          />
        </svg>
        <i style={{ left: selected.x / 3.2 + "%", top: selected.y + "%" }} />
        {!!last && (
          <input
            type="range"
            aria-label="Explore training data"
            aria-valuetext={dateText(shown.date, zone) + ", " + unit(shown.value)}
            min="0"
            max={last}
            value={index}
            onChange={(e) => setCursor(+e.target.value)}
          />
        )}
      </div>
      <div className="between small muted">
        {last ? (
          <>
            <span>{dateText(points[0].date, zone, { month: "short", day: "numeric" })}</span>
            <span>{points.length} entries</span>
            <span>{dateText(points[last].date, zone, { month: "short", day: "numeric" })}</span>
          </>
        ) : (
          <span>First entry · Log another to see a trend.</span>
        )}
      </div>
    </div>
  );
}
