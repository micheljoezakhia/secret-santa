import { useId } from "react";

type PostmarkProps = {
  top?: string;
  bottom?: string;
  /** One or two short lines in the middle, e.g. ["24 DEC", "2026"] */
  center?: [string, string?];
  waves?: boolean;
  className?: string;
  title?: string;
};

/**
 * Circular cancellation postmark with optional wavy cancel lines.
 * Drawn with currentColor so it inherits ink color from the parent.
 */
export function Postmark({
  top = "SEALED SANTA",
  bottom = "NORTH POLE",
  center = ["25 DEC", undefined],
  waves = true,
  className,
  title,
}: PostmarkProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox={waves ? "0 0 230 120" : "0 0 120 120"}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <g transform="translate(60 60)" fill="none" stroke="currentColor">
        <circle r="54" strokeWidth="3" />
        <circle r="33" strokeWidth="1.5" />
        <path id={`${id}t`} d="M -41 0 A 41 41 0 0 1 41 0" stroke="none" />
        <path id={`${id}b`} d="M -50 0 A 50 50 0 0 0 50 0" stroke="none" />
        <text
          fill="currentColor"
          stroke="none"
          fontFamily="var(--font-mono)"
          fontSize="12.5"
          fontWeight="700"
          letterSpacing="2.4"
        >
          <textPath href={`#${id}t`} startOffset="50%" textAnchor="middle">
            {top}
          </textPath>
        </text>
        <text
          fill="currentColor"
          stroke="none"
          fontFamily="var(--font-mono)"
          fontSize="12.5"
          fontWeight="700"
          letterSpacing="2.4"
        >
          <textPath href={`#${id}b`} startOffset="50%" textAnchor="middle">
            {bottom}
          </textPath>
        </text>
        <text
          fill="currentColor"
          stroke="none"
          textAnchor="middle"
          fontFamily="var(--font-mono)"
          fontWeight="700"
          fontSize={center[1] ? 13 : 15}
          y={center[1] ? -2 : 5}
        >
          {center[0]}
        </text>
        {center[1] ? (
          <text
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            fontFamily="var(--font-mono)"
            fontWeight="700"
            fontSize="12"
            y="14"
          >
            {center[1]}
          </text>
        ) : null}
      </g>
      {waves ? (
        <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          {[30, 48, 66, 84].map((y) => (
            <path
              key={y}
              d={`M 122 ${y} q 13 -9 26 0 t 26 0 t 26 0 t 26 0`}
            />
          ))}
        </g>
      ) : null}
    </svg>
  );
}
