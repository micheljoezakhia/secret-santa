import type { CSSProperties } from "react";

type WaxSealProps = {
  size?: number;
  /** Text pressed into the wax: an initial, or a short word. */
  mark?: string;
  className?: string;
  style?: CSSProperties;
};

/**
 * A glossy cranberry wax seal with an embossed ring and mark.
 * The uneven outer edge comes from a few overlapping blobs.
 */
export function WaxSeal({ size = 72, mark = "S", className = "", style }: WaxSealProps) {
  const ring = Math.round(size * 0.68);
  return (
    <span
      aria-hidden
      className={`relative inline-grid place-items-center ${className}`}
      style={{ width: size, height: size, ...style }}
    >
      {/* drips that make the edge irregular */}
      <span className="wax absolute rounded-full" style={{ inset: "4% 2% 6% 5%" }} />
      <span className="wax absolute rounded-[46%_54%_50%_50%]" style={{ inset: "0 6% 3% 0" }} />
      <span className="wax absolute rounded-[52%_48%_44%_56%]" style={{ inset: "5% 0 0 7%" }} />
      <span
        className="relative grid place-items-center rounded-full"
        style={{
          width: ring,
          height: ring,
          background: "radial-gradient(circle at 50% 40%, #b52235, #8a1a29 70%)",
          boxShadow: "inset 0 3px 6px rgb(50 4 12 / 0.7), inset 0 -2px 3px rgb(255 150 160 / 0.35), 0 1px 0 rgb(255 170 180 / 0.25)",
        }}
      >
        <span
          className="display select-none leading-none"
          style={{
            fontSize: ring * (mark.length > 1 ? 0.34 : 0.62),
            color: "#7a1222",
            textShadow: "0 1px 0 rgb(255 160 170 / 0.45), 0 -1px 0 rgb(40 2 8 / 0.6)",
            letterSpacing: mark.length > 1 ? "0.04em" : 0,
          }}
        >
          {mark}
        </span>
      </span>
    </span>
  );
}
