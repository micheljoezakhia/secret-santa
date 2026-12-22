import type { ReactNode } from "react";

type StampProps = {
  icon: ReactNode;
  value: string;
  caption?: string;
  tone?: "pine" | "wax" | "ink";
  className?: string;
};

const tones = {
  pine: "bg-pine-700 text-paper",
  wax: "bg-wax text-paper",
  ink: "bg-ink text-paper",
} as const;

/** A perforated postage stamp. Purely decorative. */
export function Stamp({ icon, value, caption = "North Pole", tone = "pine", className = "" }: StampProps) {
  return (
    <div aria-hidden className={`stamp inline-block ${className}`}>
      <div
        className={`relative flex aspect-[4/5] w-full flex-col items-center justify-between overflow-hidden px-1 py-1.5 ${tones[tone]}`}
      >
        <span className="label whitespace-nowrap text-[7px] leading-none tracking-[0.12em] opacity-90">{caption}</span>
        <span className="grid place-items-center opacity-95">{icon}</span>
        <span className="display text-[19px] leading-none text-gold">{value}</span>
        <span className="pointer-events-none absolute inset-1 border border-current opacity-25" />
      </div>
    </div>
  );
}
