"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
} from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { burstFromElement } from "@/lib/confetti";
import { WaxSeal } from "./WaxSeal";

type Phase = "closed" | "cracking" | "opening" | "open";

type SealedEnvelopeProps = {
  /** Handwritten on the front, e.g. "For Yara". */
  addressee: string;
  /** Small typewriter line under the addressee. */
  subline?: string;
  sealMark?: string;
  /** What is written on the letter inside. */
  letter: ReactNode;
  /**
   * Called when the seal breaks. Return false (or throw) to keep the envelope shut,
   * for example when the server refuses or the network fails.
   */
  onOpen?: () => Promise<boolean | void> | boolean | void;
  initiallyOpen?: boolean;
  holdMs?: number;
  /** Decoration on the bottom-right of the envelope, e.g. a stamp. */
  corner?: ReactNode;
  /** Shows the seal but doesn't let it break yet (e.g. before the draw). */
  disabled?: boolean;
  /** Replaces the "press and hold" hint under the envelope. */
  hint?: ReactNode;
  className?: string;
};

const RING_R = 46;
const RING_C = 2 * Math.PI * RING_R;

/**
 * The signature interaction: press and hold the wax seal until it cracks,
 * the flap swings open and the letter slides out.
 * Works with mouse, touch and keyboard (hold Space or Enter).
 */
export function SealedEnvelope({
  addressee,
  subline,
  sealMark = "S",
  letter,
  onOpen,
  initiallyOpen = false,
  holdMs = 1100,
  corner,
  disabled = false,
  hint,
  className = "",
}: SealedEnvelopeProps) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>(initiallyOpen ? "open" : "closed");
  const [error, setError] = useState<string | null>(null);

  const progress = useMotionValue(0);
  const dashOffset = useTransform(progress, (p) => RING_C * (1 - p));
  const sealScale = useTransform(progress, [0, 1], [1, 1.1]);
  const sealRotate = useTransform(progress, (p) => Math.sin(p * 38) * p * 5);

  const phaseRef = useRef<Phase>(phase);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const letterRef = useRef<HTMLDivElement>(null);
  const celebrated = useRef(initiallyOpen);

  useEffect(() => {
    phaseRef.current = phase;
    if (phase === "open" && !celebrated.current) {
      celebrated.current = true;
      const el = letterRef.current;
      window.setTimeout(() => {
        burstFromElement(el);
        el?.focus({ preventScroll: true });
      }, reduce ? 0 : 420);
    }
  }, [phase, reduce]);

  useEffect(() => () => anim.current?.stop(), []);

  const crack = async () => {
    if (phaseRef.current !== "closed") return;
    phaseRef.current = "cracking";
    setPhase("cracking");
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(35);
    let ok = true;
    try {
      ok = (await onOpen?.()) !== false;
    } catch {
      ok = false;
    }
    if (!ok) {
      phaseRef.current = "closed";
      progress.set(0);
      setPhase("closed");
      setError("The seal held. Check your connection and try again.");
      return;
    }
    const next: Phase = reduce ? "open" : "opening";
    phaseRef.current = next;
    setPhase(next);
  };

  const press = () => {
    if (disabled || phaseRef.current !== "closed") return;
    setError(null);
    anim.current?.stop();
    const remaining = (holdMs / 1000) * (1 - progress.get());
    anim.current = animate(progress, 1, {
      duration: Math.max(0.05, remaining),
      ease: "linear",
      onComplete: () => void crack(),
    });
  };

  const release = () => {
    if (phaseRef.current !== "closed" || progress.get() >= 1) return;
    anim.current?.stop();
    anim.current = animate(progress, 0, { duration: 0.35, ease: "easeOut" });
  };

  const isOpen = phase === "open";
  const flapUp = phase === "opening" || phase === "open";
  const showHalves = phase === "cracking" || phase === "opening";

  return (
    <div className={`mx-auto w-full max-w-[460px] ${className}`}>
      <motion.div
        initial={false}
        animate={{ paddingTop: isOpen ? "46%" : "0%" }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 20 }}
      >
        <div
          className="airmail relative aspect-[10/7] w-full"
          style={{ perspective: 1300, padding: 7 }}
        >
          <div className="relative h-full w-full">
            {/* inside of the envelope */}
            <div
              className="absolute inset-0 rounded-[2px]"
              style={{
                background: "linear-gradient(180deg, #d9ceb8, #e8dfcd 60%)",
                boxShadow: "inset 0 10px 24px rgb(28 34 64 / 0.25)",
              }}
            />

            {/* flap */}
            <motion.div
              className="absolute inset-0"
              style={{ transformOrigin: "50% 0%", transformStyle: "preserve-3d", zIndex: isOpen ? 5 : 30 }}
              initial={false}
              animate={{ rotateX: flapUp ? 180 : 0 }}
              transition={reduce ? { duration: 0 } : { duration: 0.6, ease: [0.65, 0, 0.35, 1] }}
              onAnimationComplete={() => {
                if (phaseRef.current === "opening") {
                  phaseRef.current = "open";
                  setPhase("open");
                }
              }}
            >
              <div
                className="absolute inset-0"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 50% 58%)",
                  backfaceVisibility: "hidden",
                  background: "linear-gradient(180deg, #fbf7ef 0%, #f1e9da 70%, #e6dcc8 100%)",
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  clipPath: "polygon(0 100%, 100% 100%, 50% 42%)",
                  backfaceVisibility: "hidden",
                  transform: "rotateX(180deg)",
                  background: "linear-gradient(0deg, #ddd2bd, #cfc3ab)",
                }}
              />
            </motion.div>

            {/* the letter */}
            <motion.div
              ref={letterRef}
              tabIndex={-1}
              aria-live="polite"
              className="paper absolute inset-x-[5%] bottom-[5%] top-[7%] z-10 overflow-hidden outline-none"
              initial={false}
              animate={{ y: isOpen ? "-72%" : "0%" }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 16, delay: 0.05 }}
            >
              <div className={isOpen ? "h-full" : "invisible h-full"}>{letter}</div>
            </motion.div>

            {/* front pocket */}
            <div className="pointer-events-none absolute inset-0 z-20" style={{ filter: "drop-shadow(0 -2px 3px rgb(28 34 64 / 0.22))" }}>
              <div
                className="absolute inset-0"
                style={{
                  clipPath: "polygon(0 0, 50% 58%, 100% 0, 100% 100%, 0 100%)",
                  background:
                    "linear-gradient(160deg, #fbf7ef 0%, #f4ecdf 45%, #ebe1cf 100%)",
                }}
              />
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                <path d="M0 100 L44 60 M100 100 L56 60" stroke="rgb(28 34 64 / 0.10)" strokeWidth="0.5" fill="none" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="absolute bottom-[9%] left-[7%] max-w-[60%] text-ink">
                <p className="script truncate text-[clamp(17px,4.6vw,24px)] leading-[1.6]">{addressee}</p>
                {subline ? <p className="label mt-0.5 truncate text-[10px] text-ink-dim">{subline}</p> : null}
              </div>
              {corner ? <div className="absolute bottom-[7%] right-[5%]">{corner}</div> : null}
            </div>

            {/* the seal */}
            {phase === "closed" ? (
              <motion.button
                type="button"
                aria-label={disabled ? "Sealed until the draw" : "Press and hold to break the seal"}
                aria-disabled={disabled || undefined}
                className={`${disabled ? "cursor-default saturate-[0.65]" : "cursor-pointer"} absolute left-1/2 top-[57%] z-40 grid size-[104px] -translate-x-1/2 -translate-y-1/2 touch-none select-none place-items-center rounded-full [-webkit-touch-callout:none]`}
                style={{ scale: sealScale, rotate: sealRotate }}
                onPointerDown={(e) => {
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    /* synthetic or already-released pointers can't be captured */
                  }
                  press();
                }}
                onPointerUp={release}
                onPointerCancel={release}
                onLostPointerCapture={release}
                onKeyDown={(e) => {
                  if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                    e.preventDefault();
                    press();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === " " || e.key === "Enter") release();
                }}
                onContextMenu={(e) => e.preventDefault()}
              >
                <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
                  <circle cx="50" cy="50" r={RING_R} fill="none" stroke="rgb(28 34 64 / 0.12)" strokeWidth="3" />
                  <motion.circle
                    cx="50"
                    cy="50"
                    r={RING_R}
                    fill="none"
                    stroke="var(--color-gold)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={RING_C}
                    style={{ strokeDashoffset: dashOffset }}
                  />
                </svg>
                <WaxSeal size={78} mark={sealMark} />
              </motion.button>
            ) : null}

            {showHalves ? (
              <div className="pointer-events-none absolute left-1/2 top-[57%] z-40 size-[104px] -translate-x-1/2 -translate-y-1/2" aria-hidden>
                {[-1, 1].map((side) => (
                  <motion.div
                    key={side}
                    className="absolute inset-0 grid place-items-center"
                    style={{ clipPath: side < 0 ? "inset(0 50% 0 0)" : "inset(0 0 0 50%)" }}
                    initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                    animate={{ x: side * 54, y: 46, rotate: side * 32, opacity: 0 }}
                    transition={{ duration: 0.75, ease: [0.3, 0.7, 0.4, 1] }}
                  >
                    <WaxSeal size={78} mark={sealMark} />
                  </motion.div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </motion.div>

      <div className="mt-4 min-h-6 text-center text-sm" aria-live="polite">
        {error ? (
          <p className="text-wax-light">{error}</p>
        ) : phase === "closed" ? (
          hint ?? (
            <p className="text-frost-dim">
              Press and hold the seal <span className="text-frost-dim/70">(or hold Space)</span>
            </p>
          )
        ) : phase === "cracking" ? (
          <p className="text-frost-dim">Breaking the seal…</p>
        ) : null}
      </div>
    </div>
  );
}
