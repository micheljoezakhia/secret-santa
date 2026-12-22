"use client";

import { CalendarPlusIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { formatMoment, milestones } from "@/lib/dates";
import { buildIcs, downloadIcs } from "@/lib/ics";
import type { RoomView } from "@/lib/types";

/** Current time, ticking. Null until mounted so server and client render the same. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const first = window.setTimeout(() => setNow(Date.now()), 0);
    const t = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, [intervalMs]);
  return now;
}

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hrs: Math.floor((s % 86400) / 3600), min: Math.floor((s % 3600) / 60), sec: s % 60 };
}

/** Countdown to the next milestone, the full timeline, and an add-to-calendar button. */
export function DatesCard({ view }: { view: RoomView }) {
  const now = useNow();
  const list = milestones(view.dates, view.draw?.at ?? null);
  if (!list.length) return null;

  const next = now == null ? null : list.find((m) => Date.parse(m.at) > now);
  const parts = next && now != null ? split(Date.parse(next.at) - now) : null;
  const ics = buildIcs(view, typeof window === "undefined" ? "" : `${window.location.origin}/r/${view.code}`);

  return (
    <section className="panel overflow-hidden p-6" aria-labelledby="dates-title">
      <h3 id="dates-title" className="display text-[1.8rem] text-frost">
        {next ? `Until the ${next.label.toLowerCase()}` : now == null ? "Key dates" : "That's a wrap"}
      </h3>

      {parts ? (
        <div className="mt-4 grid grid-cols-4 gap-2" role="timer" aria-live="off" aria-label={`${parts.days} days, ${parts.hrs} hours, ${parts.min} minutes left`}>
          {(
            [
              ["days", parts.days],
              ["hrs", parts.hrs],
              ["min", parts.min],
              ["sec", parts.sec],
            ] as const
          ).map(([label, n]) => (
            <div key={label} className="rounded-xl bg-pine-950/70 px-2 py-3 text-center ring-1 ring-gold/20">
              <p className="display text-[clamp(2rem,6vw,2.6rem)] tabular-nums leading-none text-gold">{String(n).padStart(2, "0")}</p>
              <p className="label mt-1.5 text-[10px] text-frost-dim">{label}</p>
            </div>
          ))}
        </div>
      ) : null}

      <ol className="mt-5 grid gap-2">
        {list.map((m) => {
          const past = now != null && Date.parse(m.at) <= now;
          return (
            <li key={m.key} className="flex items-baseline justify-between gap-3 text-sm">
              <span className={past ? "text-frost-dim line-through decoration-frost/30" : "text-frost"}>{m.label}</span>
              <span className="font-mono text-[13px] text-frost-dim">{formatMoment(m.at)}</span>
            </li>
          );
        })}
      </ol>

      {ics ? (
        <button
          type="button"
          className="btn btn-ghost btn-sm mt-5"
          onClick={() => downloadIcs(`secret-santa-${view.code}.ics`, buildIcs(view, `${window.location.origin}/r/${view.code}`)!)}
        >
          <CalendarPlusIcon size={16} />
          Add to calendar
        </button>
      ) : null}
    </section>
  );
}
