"use client";

import { fromLocalInput, toLocalInput } from "@/lib/dates";
import type { RoomDates } from "@/lib/types";

const fields: { key: keyof RoomDates; label: string; hint: string }[] = [
  { key: "exchangeAt", label: "Gift swap", hint: "When everyone hands over their gifts." },
  { key: "endsAt", label: "Secret Santa ends", hint: "The big reveal: everyone sees who had who." },
  { key: "drawAt", label: "Automatic draw (optional)", hint: "Leave empty to seal the draw yourself from the organizer desk." },
];

export function DatesFields({ value, onChange, idPrefix = "dt" }: { value: RoomDates; onChange: (d: RoomDates) => void; idPrefix?: string }) {
  return (
    <div className="grid gap-5">
      {fields.map((f) => (
        <div key={f.key} className="grid gap-1.5">
          <label htmlFor={`${idPrefix}-${f.key}`} className="text-sm font-semibold text-frost">
            {f.label}
          </label>
          <div className="flex gap-2">
            <input
              id={`${idPrefix}-${f.key}`}
              type="datetime-local"
              className="field [color-scheme:dark]"
              value={toLocalInput(value[f.key])}
              onChange={(e) => onChange({ ...value, [f.key]: fromLocalInput(e.target.value) })}
              aria-describedby={`${idPrefix}-${f.key}-hint`}
            />
            {value[f.key] ? (
              <button type="button" className="btn btn-ghost btn-sm shrink-0" onClick={() => onChange({ ...value, [f.key]: null })}>
                Clear
              </button>
            ) : null}
          </div>
          <p id={`${idPrefix}-${f.key}-hint`} className="text-sm text-frost-dim">
            {f.hint}
          </p>
        </div>
      ))}
    </div>
  );
}
