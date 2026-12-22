"use client";

import { ArrowSquareOutIcon, CheckIcon, GiftIcon, HandHeartIcon, ShoppingBagIcon } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { GIFT_STEPS, type GiftStatus, type RoomView } from "@/lib/types";
import { hostOf } from "./WishlistEditor";

const icons: Record<GiftStatus, ReactNode> = {
  bought: <ShoppingBagIcon size={20} />,
  wrapped: <GiftIcon size={20} />,
  given: <HandHeartIcon size={20} />,
};

/** Your match's wishlist on paper, plus a tracker for the gift you're preparing. */
export function MatchCard({ view, onView }: { view: RoomView; onView: (v: RoomView) => void }) {
  const me = view.me!;
  const match = me.match!;
  return (
    <div className="grid gap-6">
      <div className="paper relative px-6 pb-6 pt-5 sm:px-8">
        <p className="label text-[10px] text-ink-dim">Wishlist</p>
        <h3 className="script mt-1 text-[clamp(1.6rem,4vw,2.1rem)] leading-[1.5] text-wax">{match.name}</h3>
        {match.wishes.length ? (
          <ol className="mt-3 grid gap-3">
            {match.wishes.map((w, i) => (
              <li key={i} className="grid grid-cols-[1.75rem_1fr] items-baseline border-b border-dashed border-ink/20 pb-3 last:border-b-0 last:pb-0">
                <span className="font-mono text-[13px] text-ink-dim">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0">
                  <span className="break-words text-ink">{w.text}</span>
                  {w.link ? (
                    <a
                      href={w.link}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="ml-2 inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-wax-deep underline-offset-4 hover:underline"
                    >
                      {hostOf(w.link)}
                      <ArrowSquareOutIcon size={13} />
                    </a>
                  ) : null}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 text-ink-dim">{match.name} hasn&apos;t written a wishlist yet. Check back closer to the swap.</p>
        )}
      </div>
      <GiftTracker view={view} onView={onView} />
    </div>
  );
}

function GiftTracker({ view, onView }: { view: RoomView; onView: (v: RoomView) => void }) {
  const reduce = useReducedMotion();
  const me = view.me!;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = me.gift ? GIFT_STEPS.findIndex((s) => s.id === me.gift) : -1;

  const set = async (status: GiftStatus | null) => {
    setBusy(true);
    setError(null);
    try {
      onView(await api<RoomView>(`/api/rooms/${view.code}/me`, { action: "setGift", status }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="gift-tracker-title">
      <h3 id="gift-tracker-title" className="text-sm font-semibold text-frost">
        Your gift for {me.match!.name}
      </h3>
      <p className="mt-0.5 text-sm text-frost-dim">They see your progress, never your name.</p>
      <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Gift progress">
        {GIFT_STEPS.map((step, i) => {
          const done = i <= current;
          return (
            <button
              key={step.id}
              type="button"
              disabled={busy}
              aria-pressed={done}
              onClick={() => void set(i === current ? (GIFT_STEPS[i - 1]?.id ?? null) : step.id)}
              className={`relative flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-sm font-semibold transition-colors disabled:cursor-wait ${
                done ? "bg-gold text-pine-950" : "bg-frost/[0.04] text-frost-dim ring-1 ring-frost/15 hover:bg-frost/10 hover:text-frost"
              }`}
            >
              <motion.span
                key={done ? "on" : "off"}
                initial={reduce || !done ? false : { scale: 0.4, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 380, damping: 18 }}
                className="flex"
              >
                {done && i < current ? <CheckIcon size={20} weight="bold" /> : icons[step.id]}
              </motion.span>
              {step.label}
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-wax-light">
          {error}
        </p>
      ) : null}
    </section>
  );
}

/** What the guest knows about the gift coming their way. */
export function SantaProgress({ view }: { view: RoomView }) {
  const me = view.me;
  if (!me || !view.draw) return null;
  const step = GIFT_STEPS.find((s) => s.id === me.santaGift);
  const index = step ? GIFT_STEPS.indexOf(step) : -1;
  return (
    <section className="rounded-2xl bg-wax/10 p-5 ring-1 ring-wax/30" aria-labelledby="santa-progress-title">
      <h3 id="santa-progress-title" className="flex items-center gap-2 font-semibold text-frost">
        <GiftIcon size={20} weight="duotone" className="text-wax-light" />
        Your gift
      </h3>
      <p className="mt-1.5 text-frost-dim">{step ? `Your Secret Santa ${step.done}.` : "Your Secret Santa hasn't marked any progress yet."}</p>
      <div className="mt-3 flex gap-1.5" aria-hidden>
        {GIFT_STEPS.map((s, i) => (
          <span key={s.id} className={`h-1.5 flex-1 rounded-full ${i <= index ? "bg-wax-light" : "bg-frost/10"}`} />
        ))}
      </div>
    </section>
  );
}
