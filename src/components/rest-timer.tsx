"use client";

import { Pause, Play, RotateCcw, SkipForward, Timer } from "lucide-react";
import { clockText } from "@/lib/session";
import { useEffect, useState } from "react";
import { changeRest, remaining, type Rest, type RestAction } from "@/lib/rest";

export function RestTimer({
  exerciseId,
  setId,
  startedAt,
  seconds,
}: {
  exerciseId: string;
  setId: string;
  startedAt: string;
  seconds: number;
}) {
  const key = `gym:rest:${exerciseId}`;
  const [clock, setClock] = useState<{ rest: Rest; now: number } | null>(null);

  useEffect(() => {
    const now = Date.now();
    const duration = seconds * 1000;
    let rest: Rest = { duration, remaining: duration, started: Math.min(Date.parse(startedAt), now) };
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? "null");
      if (
        saved?.setId === setId &&
        Number.isFinite(saved.rest?.remaining) &&
        saved.rest.duration > 0 &&
        (saved.rest.started === null || Number.isFinite(saved.rest.started))
      )
        rest = saved.rest;
    } catch {
      /* Storage is optional. */
    }
    const ready = window.setTimeout(() => setClock({ rest, now }), 0);
    return () => window.clearTimeout(ready);
  }, [key, setId, startedAt, seconds]);

  const left = clock ? Math.ceil(remaining(clock.rest, clock.now) / 1000) : 0;
  const ticking = left > 0 && clock?.rest.started !== null;
  useEffect(() => {
    if (!ticking) return;
    function tick() {
      setClock((current) => current && { ...current, now: Date.now() });
    }
    const interval = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [ticking]);

  if (!clock) return <div className="rest-space" />;
  function adjust(action: RestAction) {
    if (!clock) return;
    const now = Date.now();
    const rest = changeRest(clock.rest, action, now);
    setClock({ rest, now });
    try {
      sessionStorage.setItem(key, JSON.stringify({ setId, rest }));
    } catch {
      /* Keep running in memory. */
    }
  }
  return (
    <section aria-label="Rest timer" className="rest">
      <div className="rest-readout">
        <Timer />
        <div>
          <span>{left ? (ticking ? "Rest" : "Paused") : "Ready"}</span>
          <strong role="timer">{clockText(left)}</strong>
        </div>
      </div>
      {left > 0 && (
        <>
          <button aria-label="Subtract 15 seconds" onClick={() => adjust(-15)}>
            −15
          </button>
          <button aria-label="Add 15 seconds" onClick={() => adjust(15)}>
            +15
          </button>
          <button
            aria-label={ticking ? "Pause" : "Resume"}
            onClick={() => adjust(ticking ? "pause" : "resume")}
          >
            {ticking ? <Pause /> : <Play />}
          </button>
        </>
      )}
      <button aria-label="Restart" onClick={() => adjust("restart")}>
        <RotateCcw />
      </button>
      {left > 0 && (
        <button aria-label="Skip rest" onClick={() => adjust("skip")}>
          <SkipForward />
        </button>
      )}
    </section>
  );
}
