"use client";

import { DetectiveIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { api } from "@/lib/api";
import { formatMoment } from "@/lib/dates";
import type { RoomView } from "@/lib/types";

/** Before the reveal, each guest can lock in a guess of who their Santa is. */
export function GuessCard({ view, onView }: { view: RoomView; onView: (v: RoomView) => void }) {
  const me = view.me;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!me || !view.draw || view.reveal) return null;

  const others = view.players.filter((p) => p.id !== me.id);
  const guessed = others.find((p) => p.id === me.guess);

  const save = async (playerId: string | null) => {
    setBusy(true);
    setError(null);
    try {
      onView(await api<RoomView>(`/api/rooms/${view.code}/me`, { action: "guess", playerId }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl bg-frost/[0.04] p-5 ring-1 ring-frost/10" aria-labelledby="guess-title">
      <h3 id="guess-title" className="flex items-center gap-2 font-semibold text-frost">
        <DetectiveIcon size={20} weight="duotone" className="text-gold" />
        Guess your Santa
      </h3>
      <p className="mt-1.5 text-sm text-frost-dim">
        Nobody sees guesses until the reveal{view.dates.endsAt ? ` on ${formatMoment(view.dates.endsAt, false)}` : ""}. You can change yours until then.
      </p>
      <label htmlFor="guess" className="sr-only">
        Your guess
      </label>
      <select
        id="guess"
        className="field mt-3"
        value={me.guess ?? ""}
        disabled={busy}
        onChange={(e) => void save(e.target.value || null)}
      >
        <option value="">No guess yet</option>
        {others.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-wax-light">
          {error}
        </p>
      ) : guessed ? (
        <p className="mt-2 text-sm text-frost">
          Locked in: <strong>{guessed.name}</strong>
        </p>
      ) : null}
    </section>
  );
}
