"use client";

import confetti from "canvas-confetti";

const COLORS = ["#c22a3c", "#e3b14c", "#f6f0e5", "#3d7663", "#e5566b"];

/** A burst of paper confetti from a point on screen (0..1 coordinates). */
export function burstFrom(x: number, y: number) {
  const base = { origin: { x, y }, colors: COLORS, disableForReducedMotion: true, zIndex: 80 };
  confetti({ ...base, particleCount: 70, spread: 75, startVelocity: 42, scalar: 0.95, ticks: 220 });
  setTimeout(() => {
    confetti({ ...base, particleCount: 40, spread: 120, startVelocity: 28, scalar: 0.7, ticks: 260, shapes: ["circle"] });
  }, 140);
}

/** Confetti centered on an element. */
export function burstFromElement(el: Element | null) {
  if (!el) return burstFrom(0.5, 0.5);
  const r = el.getBoundingClientRect();
  burstFrom((r.left + r.width / 2) / window.innerWidth, (r.top + r.height / 2) / window.innerHeight);
}

/** Two side cannons, used for the big reveal. */
export function celebrate() {
  const end = Date.now() + 1400;
  const frame = () => {
    confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors: COLORS, disableForReducedMotion: true, zIndex: 80 });
    confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors: COLORS, disableForReducedMotion: true, zIndex: 80 });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}
