"use client";

import { useState } from "react";
import { DatesFields } from "@/components/create/DatesFields";
import { datesProblem } from "@/lib/dates";
import type { AdminAction } from "@/lib/schemas";
import type { RoomDates } from "@/lib/types";

export function DatesPanel({ dates, drawn, act }: { dates: RoomDates; drawn: boolean; act: (a: AdminAction) => Promise<unknown> }) {
  const [value, setValue] = useState<RoomDates>(dates ?? { drawAt: null, exchangeAt: null, endsAt: null });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  return (
    <section className="panel p-6" aria-labelledby="dates-panel-title">
      <h2 id="dates-panel-title" className="display text-[1.9rem] text-frost">
        Dates
      </h2>
      <form
        className="mt-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const problem = datesProblem(value);
          if (problem) return setStatus({ kind: "error", text: problem });
          setBusy(true);
          setStatus(null);
          try {
            await act({ action: "setDates", dates: value });
            setStatus({ kind: "ok", text: "Saved." });
          } catch (err) {
            setStatus({ kind: "error", text: (err as Error).message });
          } finally {
            setBusy(false);
          }
        }}
      >
        <DatesFields value={value} onChange={setValue} idPrefix="admin-dt" />
        {drawn && value.drawAt ? <p className="mt-3 text-sm text-frost-dim">The draw already happened, so the automatic draw time won&apos;t be used.</p> : null}
        <div className="mt-5 flex items-center gap-3">
          <button type="submit" className="btn btn-ghost" disabled={busy}>
            {busy ? "Saving…" : "Save dates"}
          </button>
          {status ? (
            <p role="status" className={`text-sm ${status.kind === "ok" ? "text-frost-dim" : "text-wax-light"}`}>
              {status.text}
            </p>
          ) : null}
        </div>
      </form>
    </section>
  );
}
