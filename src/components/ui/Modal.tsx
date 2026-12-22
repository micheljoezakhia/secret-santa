"use client";

import { XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Native <dialog> modal: focus is trapped and Escape closes it for free.
 * Styled as a sheet of paper.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`paper m-auto w-[calc(100%-2rem)] p-0 text-ink backdrop:bg-pine-950/75 backdrop:backdrop-blur-[2px] open:animate-[modal-in_0.35s_var(--ease-spring)] ${wide ? "max-w-xl" : "max-w-md"}`}
    >
      <div className="relative p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 className="display text-[1.9rem] text-ink">{title}</h2>
          <button type="button" onClick={onClose} className="-mr-2 -mt-1 rounded-full p-2 text-ink-dim hover:bg-ink/5 hover:text-ink" aria-label="Close">
            <XIcon size={20} />
          </button>
        </div>
        <div className="mt-4">{open ? children : null}</div>
      </div>
    </dialog>
  );
}
