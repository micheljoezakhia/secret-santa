"use client";

import { useState } from "react";
import type { AdminAction } from "@/lib/schemas";
import { CURRENCIES } from "@/lib/format";
import type { RoomView } from "@/lib/types";

export function RoomDetailsPanel({ room, act }: { room: RoomView; act: (a: AdminAction) => Promise<unknown> }) {
  const [name, setName] = useState(room.name);
  const [amount, setAmount] = useState(room.budget ? String(room.budget.amount) : "");
  const [currency, setCurrency] = useState(room.budget?.currency ?? "EUR");
  const [note, setNote] = useState(room.note);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <section className="panel p-6" aria-labelledby="details-title">
      <h2 id="details-title" className="display text-[1.9rem] text-frost">
        Room details
      </h2>
      <form
        className="mt-4 grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setStatus(null);
          try {
            await act({
              action: "updateRoom",
              name,
              note,
              budget: amount.trim() ? { amount: Number(amount), currency } : null,
            });
            setStatus({ kind: "ok", text: "Saved." });
          } catch (err) {
            setStatus({ kind: "error", text: (err as Error).message });
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="grid gap-2">
          <label htmlFor="d-name" className="text-sm font-semibold text-frost">
            Room name
          </label>
          <input id="d-name" className="field" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="grid grid-cols-[1fr_100px] gap-3">
          <div className="grid gap-2">
            <label htmlFor="d-budget" className="text-sm font-semibold text-frost">
              Budget
            </label>
            <input
              id="d-budget"
              className="field"
              inputMode="numeric"
              placeholder="None"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
            />
          </div>
          <div className="grid gap-2">
            <label htmlFor="d-cur" className="text-sm font-semibold text-frost">
              Currency
            </label>
            <select id="d-cur" className="field" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid gap-2">
          <label htmlFor="d-note" className="text-sm font-semibold text-frost">
            Note for everyone
          </label>
          <textarea id="d-note" className="field min-h-20 resize-y" maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className="btn btn-ghost" disabled={busy}>
            {busy ? "Saving…" : "Save details"}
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
