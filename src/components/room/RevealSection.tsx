"use client";

import { ArrowRightIcon, CheckCircleIcon, SealCheckIcon, WarningIcon, XCircleIcon } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { Fragment, useEffect, useState } from "react";
import { celebrate } from "@/lib/confetti";
import { formatMoment } from "@/lib/dates";
import type { RoomView } from "@/lib/types";
import { canonicalDraw, chains, sha256Hex } from "@/lib/verify";

/** The end of the game: who had who, who guessed right, and proof the draw never changed. */
export function RevealSection({ view }: { view: RoomView }) {
  const reduce = useReducedMotion();
  const reveal = view.reveal!;
  const draw = view.draw!;
  const nameOf = new Map(view.players.map((p) => [p.id, p.name]));
  const me = view.me;
  const santaId = me ? (reveal.pairs.find(([, r]) => r === me.id)?.[0] ?? null) : null;
  const myGuess = me ? reveal.guesses.find((g) => g.playerId === me.id) : undefined;
  const loops = chains(reveal.pairs);
  const right = reveal.guesses.filter((g) => g.correct).length;

  // one round of confetti per device, the first time the reveal is seen
  useEffect(() => {
    const k = `sealed-santa:revealed:${view.code}:${draw.number}`;
    if (localStorage.getItem(k)) return;
    localStorage.setItem(k, "1");
    const t = window.setTimeout(celebrate, 500);
    return () => window.clearTimeout(t);
  }, [view.code, draw.number]);

  let order = 0;
  return (
    <section className="mt-10" aria-labelledby="reveal-title">
      <div className="airmail">
        <div className="paper px-5 py-8 sm:px-10 sm:py-10">
          <h2 id="reveal-title" className="display text-[clamp(2.6rem,7vw,4.6rem)] text-ink">
            The big reveal
          </h2>
          <p className="mt-2 max-w-[55ch] text-ink-dim">
            Secret Santa is over. Here&apos;s who had who, revealed {formatMoment(reveal.at)}.
          </p>

          {me && santaId ? (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 16, rotate: -2 }}
              animate={{ opacity: 1, y: 0, rotate: -1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 120, damping: 16 }}
              className="mt-8 inline-block rounded-md bg-wax px-6 py-5 text-paper shadow-[0_14px_30px_-14px_rgb(138_26_41/0.9)]"
            >
              <p className="label text-[10px] text-paper/80">Your Secret Santa was</p>
              <p className="script mt-1 text-[clamp(2rem,6vw,2.8rem)] leading-[1.45]">{nameOf.get(santaId)}</p>
              {myGuess ? (
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                  {myGuess.correct ? <CheckCircleIcon size={18} weight="fill" /> : <XCircleIcon size={18} weight="fill" />}
                  {myGuess.correct ? "You guessed it!" : `You guessed ${nameOf.get(myGuess.guessId) ?? "someone who left"}.`}
                </p>
              ) : null}
            </motion.div>
          ) : null}

          <h3 className="mt-10 text-sm font-semibold text-ink">Who gave to whom</h3>
          <div className="mt-3 grid gap-4">
            {loops.map((loop, li) => (
              <ol key={li} className="flex flex-wrap items-center gap-x-1.5 gap-y-3" aria-label={`Gift loop ${li + 1}`}>
                {[...loop, loop[0]].map((id, i) => {
                  const delay = reduce ? 0 : 0.35 + order++ * 0.07;
                  const isMe = id === me?.id;
                  return (
                    <Fragment key={`${id}-${i}`}>
                      {i > 0 ? (
                        <motion.li
                          aria-hidden
                          initial={reduce ? false : { opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay }}
                          className="text-wax"
                        >
                          <ArrowRightIcon size={18} weight="bold" />
                        </motion.li>
                      ) : null}
                      <motion.li
                        initial={reduce ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay, type: "spring", stiffness: 260, damping: 20 }}
                        className={`tag text-base ${isMe ? "bg-gold! font-semibold" : "bg-paper-dim!"} ${i === loop.length ? "opacity-60" : ""}`}
                      >
                        {nameOf.get(id) ?? "?"}
                        {isMe ? <span className="text-xs text-ink-dim">you</span> : null}
                      </motion.li>
                    </Fragment>
                  );
                })}
              </ol>
            ))}
          </div>

          {reveal.guesses.length ? (
            <>
              <h3 className="mt-10 text-sm font-semibold text-ink">
                Guesses: {right} of {reveal.guesses.length} right
              </h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {reveal.guesses.map((g) => (
                  <li
                    key={g.playerId}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ring-1 ${
                      g.correct ? "bg-pine-700 text-frost ring-pine-700" : "bg-transparent text-ink-dim ring-ink/20"
                    }`}
                  >
                    {g.correct ? <CheckCircleIcon size={16} weight="fill" className="text-gold" /> : <XCircleIcon size={16} />}
                    {nameOf.get(g.playerId)}
                    <span className="opacity-70">guessed {nameOf.get(g.guessId) ?? "someone who left"}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          <VerifyDraw view={view} />
        </div>
      </div>
    </section>
  );
}

/** Recomputes the sealed fingerprint from the revealed draw, right here in the browser. */
function VerifyDraw({ view }: { view: RoomView }) {
  const [state, setState] = useState<"idle" | "checking" | "match" | "mismatch">("idle");
  const reveal = view.reveal!;
  const draw = view.draw!;

  const check = async () => {
    setState("checking");
    const hex = await sha256Hex(canonicalDraw(view.code, draw.number, reveal.salt, reveal.pairs));
    setState(hex === draw.commitment ? "match" : "mismatch");
  };

  return (
    <div className="mt-10 border-t border-dashed border-ink/25 pt-6">
      <h3 className="text-sm font-semibold text-ink">Check the draw wasn&apos;t changed</h3>
      <p className="mt-1 max-w-[62ch] text-sm text-ink-dim">
        When the draw was sealed, everyone could see its fingerprint. The secret that makes it is public now, so your browser can rebuild the fingerprint from the
        pairs above and compare.
      </p>
      <dl className="mt-4 grid gap-1 font-mono text-[12px] text-ink-dim">
        <div className="flex flex-wrap gap-x-2">
          <dt>Fingerprint:</dt>
          <dd className="break-all text-ink">{draw.commitment}</dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt>Secret:</dt>
          <dd className="break-all text-ink">{reveal.salt}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-ink btn-sm" onClick={() => void check()} disabled={state === "checking"}>
          <SealCheckIcon size={16} />
          {state === "checking" ? "Checking…" : "Check it"}
        </button>
        {state === "match" ? (
          <p role="status" className="flex items-center gap-1.5 text-sm font-semibold text-pine-700">
            <CheckCircleIcon size={18} weight="fill" />
            It matches. This is exactly the draw sealed on {formatMoment(draw.at)}.
          </p>
        ) : state === "mismatch" ? (
          <p role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-wax">
            <WarningIcon size={18} weight="fill" />
            It doesn&apos;t match. Something changed after the draw was sealed.
          </p>
        ) : null}
      </div>
    </div>
  );
}
