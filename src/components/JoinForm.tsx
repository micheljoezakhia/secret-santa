"use client";

import { ArrowRightIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { formatCodeInput, normalizeCode } from "@/lib/codes";

/** Room code entry styled as a parcel label. Accepts a code or a pasted room link. */
export function JoinForm({ className = "" }: { className?: string }) {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className={`paper flex flex-col gap-2 p-3 sm:p-3.5 ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        const code = normalizeCode(value);
        if (!code) {
          setError("Room codes have 8 letters and numbers, like K7QM-9XPT.");
          return;
        }
        router.push(`/r/${code}`);
      }}
    >
      <label htmlFor={id} className="label text-[11px] text-ink-dim">
        Got a room code?
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          value={value}
          onChange={(e) => {
            setError(null);
            const v = e.target.value;
            setValue(v.includes("/") ? v : formatCodeInput(v));
          }}
          inputMode="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="K7QM-9XPT"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          className="field-paper min-w-0 flex-1 font-mono text-lg tracking-[0.2em] uppercase"
        />
        <button type="submit" className="btn btn-ink shrink-0">
          Open
          <ArrowRightIcon size={18} weight="bold" />
        </button>
      </div>
      {error ? (
        <p id={`${id}-err`} className="text-sm text-wax">
          {error}
        </p>
      ) : null}
    </form>
  );
}
