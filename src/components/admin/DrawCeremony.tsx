"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { WaxSeal } from "@/components/postal/WaxSeal";
import { initials } from "@/lib/format";

/**
 * Full-screen moment while the server shuffles: one envelope per guest,
 * changing places until the draw comes back, then stamped as sealed.
 * The on-screen shuffle is only theatre; the real draw happens on the server.
 */
export function DrawCeremony({
  names,
  phase,
  result,
  error,
  onClose,
}: {
  names: string[];
  phase: "shuffling" | "sealed" | "error";
  result?: { number: number; commitment: string };
  error?: string;
  onClose: () => void;
}) {
  const reduce = useReducedMotion();
  const [order, setOrder] = useState(() => names.map((_, i) => i));

  useEffect(() => {
    if (phase !== "shuffling" || reduce) return;
    const t = window.setInterval(() => {
      setOrder((o) => {
        const a = o.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      });
    }, 260);
    return () => window.clearInterval(t);
  }, [phase, reduce]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Sealing the draw" className="fixed inset-0 z-[70] grid place-items-center bg-pine-950/90 p-5 backdrop-blur-sm">
      <div className="w-full max-w-3xl text-center">
        <p className="label text-[11px] text-gold" aria-live="polite">
          {phase === "shuffling" ? "Shuffling with a cryptographic random generator" : phase === "sealed" ? `Draw No. ${result?.number} sealed` : "The draw didn't go through"}
        </p>
        <h2 className="display mt-3 text-[clamp(2.4rem,6vw,4rem)] text-frost">
          {phase === "shuffling" ? "Sorting the mail…" : phase === "sealed" ? "Every envelope is sealed" : "Nothing was changed"}
        </h2>

        <ul className="mx-auto mt-10 flex max-w-2xl flex-wrap justify-center gap-3">
          {order.map((idx) => (
            <motion.li
              key={idx}
              layout={!reduce}
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
              className="paper relative grid h-[58px] w-[82px] place-items-center"
            >
              <span aria-hidden className="absolute inset-0" style={{ clipPath: "polygon(0 0,100% 0,50% 55%)", background: "rgb(28 34 64 / 0.06)" }} />
              {phase === "sealed" ? (
                <motion.span initial={reduce ? false : { scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: (idx % 12) * 0.05, type: "spring", stiffness: 380, damping: 18 }}>
                  <WaxSeal size={34} mark={initials(names[idx]).slice(0, 1)} />
                </motion.span>
              ) : (
                <span className="font-mono text-sm font-bold text-ink-dim">{initials(names[idx])}</span>
              )}
            </motion.li>
          ))}
        </ul>

        {phase === "sealed" && result ? (
          <div className="mx-auto mt-10 max-w-lg">
            <p className="text-frost-dim">Fingerprint of this draw. It&apos;s checkable against the full list at the reveal.</p>
            <p className="mt-2 break-all font-mono text-sm text-gold">{result.commitment}</p>
          </div>
        ) : null}
        {phase === "error" ? <p className="mx-auto mt-8 max-w-lg text-wax-light">{error}</p> : null}

        {phase !== "shuffling" ? (
          <button type="button" className="btn btn-wax mt-10 px-8 py-4" onClick={onClose} autoFocus>
            {phase === "sealed" ? "Back to the desk" : "Close"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
