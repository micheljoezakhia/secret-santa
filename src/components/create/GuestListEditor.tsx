"use client";

import { PlusIcon, XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { splitNames } from "@/lib/format";

/** Type a name and press Enter, or paste a whole list. Names become luggage tags. */
export function GuestListEditor({
  names,
  onChange,
  existing = [],
  max = 60,
}: {
  names: string[];
  onChange: (names: string[]) => void;
  /** Names already in the room (when adding later), used for duplicate checks. */
  existing?: string[];
  max?: number;
}) {
  const id = useId();
  const reduce = useReducedMotion();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const add = (raw: string) => {
    const incoming = splitNames(raw);
    if (!incoming.length) return;
    const taken = new Set([...existing, ...names].map((n) => n.toLocaleLowerCase()));
    const next = [...names];
    const dupes: string[] = [];
    for (const n of incoming) {
      const k = n.toLocaleLowerCase();
      if (taken.has(k)) {
        dupes.push(n);
        continue;
      }
      taken.add(k);
      next.push(n);
    }
    if (next.length + existing.length > max) {
      setError(`A room can hold up to ${max} guests.`);
      return;
    }
    onChange(next);
    setValue("");
    setError(dupes.length ? `Already on the list: ${dupes.join(", ")}. Add a last initial to tell people apart.` : null);
  };

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-frost">
        Add a guest
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          className="field"
          value={value}
          placeholder="Type a name, then press Enter"
          autoComplete="off"
          maxLength={400}
          onChange={(e) => {
            setError(null);
            setValue(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(value);
            }
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text");
            if (/[\n,;]/.test(text)) {
              e.preventDefault();
              add(text);
            }
          }}
        />
        <button type="button" className="btn btn-ghost shrink-0" onClick={() => add(value)} disabled={!value.trim()}>
          <PlusIcon size={18} weight="bold" />
          Add
        </button>
      </div>
      <p className="mt-2 text-sm text-frost-dim">Tip: paste a whole list separated by commas or new lines.</p>
      {error ? <p className="mt-2 text-sm text-wax-light">{error}</p> : null}

      <ul className="mt-5 flex flex-wrap gap-2.5" aria-label="Guests">
        <AnimatePresence initial={false}>
          {names.map((n, i) => (
            <motion.li
              key={n}
              layout={!reduce}
              initial={reduce ? false : { opacity: 0, scale: 0.8, rotate: -4 }}
              animate={{ opacity: 1, scale: 1, rotate: i % 2 ? 1 : -1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 380, damping: 26 }}
              className="tag"
            >
              <span className="font-semibold">{n}</span>
              <button
                type="button"
                className="-mr-1 rounded-full p-1 text-ink-dim hover:bg-ink/10 hover:text-ink"
                aria-label={`Remove ${n}`}
                onClick={() => onChange(names.filter((x) => x !== n))}
              >
                <XIcon size={14} weight="bold" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
