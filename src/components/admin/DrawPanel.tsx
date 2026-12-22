"use client";

import { ArrowsClockwiseIcon, CircleNotchIcon, ConfettiIcon, ShuffleIcon, XIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";
import { WaxSeal } from "@/components/postal/WaxSeal";
import type { ConfirmRequest } from "@/components/ui/ConfirmModal";
import { GiftTally } from "@/components/room/GiftTally";
import { CopyButton } from "@/components/ui/CopyButton";
import type { AdminAction } from "@/lib/schemas";
import { initials } from "@/lib/format";
import type { AdminView, DrawStyle } from "@/lib/types";
import { DrawCeremony } from "./DrawCeremony";

const dateTime = (iso: string) =>
  new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export function DrawPanel({
  data,
  act,
  confirm,
}: {
  data: AdminView;
  act: (a: AdminAction) => Promise<AdminView>;
  confirm: (r: ConfirmRequest) => void;
}) {
  const { room, players } = data;
  const [ceremony, setCeremony] = useState<null | { phase: "shuffling" | "sealed" | "error"; error?: string; result?: { number: number; commitment: string } }>(null);
  const opened = players.filter((p) => p.opened).length;
  const canDraw = players.length >= 3;

  const runDraw = async () => {
    setCeremony({ phase: "shuffling" });
    const minimum = new Promise((r) => setTimeout(r, 1900));
    try {
      const [next] = await Promise.all([act({ action: "draw" }), minimum]);
      const d = next.room.draw;
      setCeremony({ phase: "sealed", result: d ? { number: d.number, commitment: d.commitment } : undefined });
    } catch (e) {
      await minimum;
      setCeremony({ phase: "error", error: (e as Error).message });
    }
  };

  return (
    <section className="panel relative overflow-hidden p-6 sm:p-8" aria-labelledby="draw-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="draw-title" className="display text-[2.2rem] text-frost">
            The draw
          </h2>
          {room.draw ? (
            <p className="mt-1 text-frost-dim">
              Draw No. {room.draw.number} sealed {dateTime(room.draw.at)}
              {room.draw.style === "circle" ? ", one big circle" : ""}
              {room.reveal ? `. Revealed ${dateTime(room.reveal.at)}.` : ""}
            </p>
          ) : (
            <p className="mt-1 max-w-[52ch] text-frost-dim">
              {canDraw
                ? "Seal it whenever you're ready. Guests who haven't joined yet can still open their envelope later."
                : "Add at least three guests to run the draw."}
            </p>
          )}
        </div>
        {room.reveal ? (
          <Link href={`/r/${room.code}`} className="btn btn-ghost">
            <ConfettiIcon size={18} />
            See the reveal
          </Link>
        ) : room.draw ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() =>
                confirm({
                  title: "Reveal everything now?",
                  body: (
                    <>
                      Everyone will see who had who and whose guess was right. Guesses lock and the draw can&apos;t change after this.
                      {room.dates.endsAt ? <> Otherwise it happens by itself on {dateTime(room.dates.endsAt)}.</> : null}
                    </>
                  ),
                  confirmLabel: "Reveal now",
                  onConfirm: () => act({ action: "reveal" }),
                })
              }
            >
              <ConfettiIcon size={18} />
              Reveal now
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() =>
                confirm({
                  title: "Redraw everyone?",
                  body: (
                    <>
                      Every guest gets a new envelope and anyone who already opened theirs will need to open the new one. Nobody keeps the same giftee as in this draw.
                    </>
                  ),
                  confirmLabel: "Redraw",
                  danger: true,
                  onConfirm: () => void runDraw(),
                })
              }
            >
              <ArrowsClockwiseIcon size={18} />
              Redraw
            </button>
          </div>
        ) : null}
      </div>

      {room.draw ? (
        <div className="mt-6 grid gap-6">
          <div>
            <p className="text-sm text-frost">
              <strong>{opened}</strong> of {players.length} have opened their envelope
            </p>
            {room.giftProgress ? <GiftTally className="mt-3" progress={room.giftProgress} total={players.length} /> : null}
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Envelope status">
              {players.map((p) => (
                <li key={p.id} title={`${p.name}: ${p.opened ? "opened" : "still sealed"}`} className="flex items-center gap-2 rounded-full bg-frost/[0.05] py-1 pl-1 pr-3 text-sm ring-1 ring-frost/10">
                  {p.opened ? (
                    <span className="grid size-7 place-items-center rounded-full border border-dashed border-frost/30 font-mono text-[10px] text-frost-dim">{initials(p.name)}</span>
                  ) : (
                    <WaxSeal size={28} mark={initials(p.name).slice(0, 1)} />
                  )}
                  <span className={p.opened ? "text-frost-dim" : "text-frost"}>{p.name}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-pine-950/50 p-4 ring-1 ring-frost/10">
            <p className="text-sm font-semibold text-frost">Draw fingerprint</p>
            <p className="mt-1 text-sm text-frost-dim">A SHA-256 hash of the sealed list. At the reveal, everyone can check it matches.</p>
            <p className="mt-3 break-all font-mono text-[13px] text-gold">{room.draw.commitment}</p>
            <div className="mt-3">
              <CopyButton value={room.draw.commitment} label="Copy fingerprint" />
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-6">
          <button type="button" className="btn btn-wax w-full py-4 text-base sm:w-auto sm:px-8" disabled={!canDraw} onClick={() => void runDraw()}>
            <ShuffleIcon size={20} weight="bold" />
            Seal the draw
          </button>
        </div>
      )}

      {room.reveal ? null : <RulesEditor data={data} act={act} drawn={!!room.draw} />}

      {room.drawLog.length > 1 ? (
        <details className="mt-6 border-t border-frost/10 pt-5">
          <summary className="cursor-pointer text-sm font-semibold text-frost">Draw history ({room.drawLog.length})</summary>
          <ol className="mt-3 grid gap-2 text-sm">
            {room.drawLog
              .slice()
              .reverse()
              .map((e) => (
                <li key={e.commitment} className="grid gap-0.5 rounded-lg bg-frost/[0.03] px-3 py-2">
                  <span className="text-frost">
                    No. {e.number}: {e.note}
                  </span>
                  <span className="font-mono text-xs text-frost-dim">
                    {dateTime(e.at)} · {e.commitment.slice(0, 16)}…
                  </span>
                </li>
              ))}
          </ol>
        </details>
      ) : null}

      {ceremony ? (
        <DrawCeremony
          names={players.map((p) => p.name)}
          phase={ceremony.phase}
          result={ceremony.result}
          error={ceremony.error}
          onClose={() => setCeremony(null)}
        />
      ) : null}
    </section>
  );
}

function RulesEditor({ data, act, drawn }: { data: AdminView; act: (a: AdminAction) => Promise<AdminView>; drawn: boolean }) {
  const { players, exclusions, drawStyle } = data;
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameOf = new Map(players.map((p) => [p.id, p.name]));

  const run = async (action: AdminAction) => {
    setBusy(true);
    setError(null);
    try {
      await act(action);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const styles: { id: DrawStyle; title: string; body: string }[] = [
    { id: "classic", title: "Classic", body: "Anyone can draw anyone except themselves." },
    { id: "circle", title: "One big circle", body: "Gifts travel around one loop, so no two people simply swap." },
  ];

  return (
    <div className="mt-8 border-t border-frost/10 pt-6">
      <h3 className="text-lg font-semibold text-frost">{drawn ? "Rules for the next draw" : "Rules"}</h3>
      {drawn ? <p className="mt-1 text-sm text-frost-dim">Changes here apply if you redraw.</p> : null}

      <fieldset className="mt-4">
        <legend className="mb-2 text-sm font-semibold text-frost">Draw style</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {styles.map((s) => (
            <label
              key={s.id}
              className={`flex cursor-pointer gap-3 rounded-xl p-4 ring-1 transition-colors ${
                drawStyle === s.id ? "bg-gold/10 ring-gold/50" : "bg-frost/[0.03] ring-frost/10 hover:bg-frost/[0.06]"
              }`}
            >
              <input
                type="radio"
                name="draw-style"
                className="mt-1 accent-[var(--color-gold)]"
                checked={drawStyle === s.id}
                disabled={busy}
                onChange={() => void run({ action: "setDrawStyle", style: s.id })}
              />
              <span>
                <span className="block font-semibold text-frost">{s.title}</span>
                <span className="mt-0.5 block text-sm text-frost-dim">{s.body}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6">
        <p className="text-sm font-semibold text-frost">Keep apart</p>
        <p className="mt-0.5 text-sm text-frost-dim">Couples, siblings or housemates who shouldn&apos;t draw each other.</p>
        <form
          className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!a || !b) return setError("Pick two people.");
            if (await run({ action: "setExclusions", pairs: [...exclusions, [a, b]] })) {
              setA("");
              setB("");
            }
          }}
        >
          <select className="field" value={a} onChange={(e) => setA(e.target.value)} aria-label="First person">
            <option value="">Choose someone</option>
            {players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select className="field" value={b} onChange={(e) => setB(e.target.value)} aria-label="Second person">
            <option value="">and someone else</option>
            {players
              .filter((p) => p.id !== a)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
          <button type="submit" className="btn btn-ghost" disabled={busy}>
            {busy ? <CircleNotchIcon size={18} className="animate-spin" /> : null}
            Keep apart
          </button>
        </form>
        {exclusions.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {exclusions.map(([x, y]) => (
              <li key={`${x}|${y}`} className="flex items-center gap-2 rounded-full bg-frost/[0.06] py-1.5 pl-3 pr-1.5 text-sm text-frost ring-1 ring-frost/10">
                {nameOf.get(x)} <span className="text-frost-dim">and</span> {nameOf.get(y)}
                <button
                  type="button"
                  aria-label={`Allow ${nameOf.get(x)} and ${nameOf.get(y)} to draw each other`}
                  className="rounded-full p-1 text-frost-dim hover:bg-frost/10 hover:text-frost"
                  onClick={() => void run({ action: "setExclusions", pairs: exclusions.filter(([p, q]) => !(p === x && q === y)) })}
                >
                  <XIcon size={13} weight="bold" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="mt-4 rounded-xl bg-wax/15 px-4 py-3 text-sm text-wax-light ring-1 ring-wax/40">
          {error}
        </p>
      ) : null}
    </div>
  );
}
