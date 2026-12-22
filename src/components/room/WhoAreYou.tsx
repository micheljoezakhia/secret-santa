"use client";

import { EyeIcon, EyeSlashIcon, LockSimpleIcon } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { api } from "@/lib/api";
import type { PlayerView, RoomView } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";

/** Name picker: every guest is a luggage tag. Picking one opens the PIN step. */
export function WhoAreYou({ view, onEntered }: { view: RoomView; onEntered: () => void }) {
  const reduce = useReducedMotion();
  const [picked, setPicked] = useState<PlayerView | null>(null);

  return (
    <section className="mt-10">
      <h2 className="display text-[clamp(2.2rem,5vw,3.2rem)] text-frost">Who are you?</h2>
      <p className="mt-2 max-w-[52ch] text-frost-dim">
        Tap your name. The first time, you&apos;ll choose a PIN so nobody else can open your envelope.
      </p>

      <ul className="mt-8 flex flex-wrap gap-3">
        {view.players.map((p, i) => (
          <motion.li
            key={p.id}
            initial={reduce ? false : { opacity: 0, y: 14, rotate: 0 }}
            animate={{ opacity: 1, y: 0, rotate: i % 3 === 0 ? -1.5 : i % 3 === 1 ? 1 : 0 }}
            transition={{ delay: Math.min(i * 0.035, 0.6), type: "spring", stiffness: 260, damping: 22 }}
          >
            <button
              type="button"
              onClick={() => setPicked(p)}
              className="tag cursor-pointer text-lg transition-transform duration-200 hover:-translate-y-0.5 hover:rotate-0"
            >
              <span className="font-semibold">{p.name}</span>
              {p.claimed ? (
                <span className="flex items-center gap-1 text-xs font-medium text-ink-dim">
                  <LockSimpleIcon size={13} weight="fill" />
                  PIN set
                </span>
              ) : null}
            </button>
          </motion.li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-frost-dim">Not on the list? Ask the organizer to add you.</p>

      <Modal open={!!picked} onClose={() => setPicked(null)} title={picked?.claimed ? `Welcome back, ${picked.name}` : "Lock your name"}>
        {picked ? (
          <PinForm
            code={view.code}
            player={picked}
            onDone={() => {
              setPicked(null);
              onEntered();
            }}
          />
        ) : null}
      </Modal>
    </section>
  );
}

function PinForm({ code, player, onDone }: { code: string; player: PlayerView; onDone: () => void }) {
  const [pin, setPin] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNew = !player.claimed;

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!/^\d{4,8}$/.test(pin)) return setError("Use 4 to 8 digits.");
        setBusy(true);
        setError(null);
        try {
          await api(`/api/rooms/${code}/enter`, { playerId: player.id, pin });
          onDone();
        } catch (err) {
          setError((err as Error).message);
          setBusy(false);
        }
      }}
    >
      <p className="leading-relaxed text-ink-dim">
        {isNew ? (
          <>
            Choose a 4 to 8 digit PIN for <strong className="text-ink">{player.name}</strong>. You&apos;ll need it to open this room on another device.
          </>
        ) : (
          <>Enter the PIN you chose for this name.</>
        )}
      </p>
      <label htmlFor="pin" className="mt-5 block text-sm font-semibold text-ink">
        {isNew ? "New PIN" : "PIN"}
      </label>
      <div className="relative mt-2">
        <input
          id="pin"
          className="field-paper pr-12 font-mono text-2xl tracking-[0.5em]"
          type={show ? "text" : "password"}
          inputMode="numeric"
          autoComplete="off"
          pattern="\d*"
          maxLength={8}
          value={pin}
          onChange={(e) => {
            setError(null);
            setPin(e.target.value.replace(/\D/g, "").slice(0, 8));
          }}
          autoFocus
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "pin-error" : undefined}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-ink-dim hover:text-ink"
          aria-label={show ? "Hide PIN" : "Show PIN"}
        >
          {show ? <EyeSlashIcon size={20} /> : <EyeIcon size={20} />}
        </button>
      </div>
      {error ? (
        <p id="pin-error" role="alert" className="mt-3 text-sm font-medium text-wax">
          {error}
        </p>
      ) : null}
      <button type="submit" className="btn btn-wax mt-6 w-full py-3.5" disabled={busy || pin.length < 4}>
        {busy ? "Checking…" : isNew ? "Lock it in" : "Unlock"}
      </button>
      {!isNew ? (
        <p className="mt-4 text-sm text-ink-dim">Not you, or forgot the PIN? The organizer can reset this name.</p>
      ) : null}
    </form>
  );
}
