"use client";

import { ArrowLeftIcon, ArrowRightIcon, SealCheckIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { api, rememberAdminKey } from "@/lib/api";
import { datesProblem, formatMoment } from "@/lib/dates";
import { CURRENCIES, formatBudget } from "@/lib/format";
import type { RoomDates } from "@/lib/types";
import { DatesFields } from "./DatesFields";
import { GuestListEditor } from "./GuestListEditor";

export type Draft = {
  name: string;
  budgetAmount: string;
  currency: string;
  note: string;
  players: string[];
  dates: RoomDates;
};

const initialDraft: Draft = {
  name: "",
  budgetAmount: "",
  currency: "EUR",
  note: "",
  players: [],
  dates: { drawAt: null, exchangeAt: null, endsAt: null },
};

type Step = {
  id: string;
  short: string;
  title: string;
  hint: string;
  validate: (d: Draft) => string | null;
};

const steps: Step[] = [
  {
    id: "room",
    short: "Room",
    title: "Name the room",
    hint: "This is what everyone sees when they open the link.",
    validate: (d) => (d.name.trim() ? null : "Give the room a name first."),
  },
  {
    id: "guests",
    short: "Guests",
    title: "Write the guest list",
    hint: "Include yourself if you're taking part. You can add more people later.",
    validate: (d) => (d.players.length >= 2 ? null : "Add at least two guests."),
  },
  {
    id: "dates",
    short: "Dates",
    title: "Set the dates",
    hint: "All optional. Guests get a countdown and can add them to their calendar.",
    validate: (d) => {
      const now = Date.now();
      const past = (iso: string | null) => iso != null && Date.parse(iso) < now;
      if (past(d.dates.drawAt)) return "The automatic draw time is already in the past.";
      if (past(d.dates.exchangeAt)) return "The gift swap date is already in the past.";
      return datesProblem(d.dates);
    },
  },
  {
    id: "seal",
    short: "Create",
    title: "Check and create",
    hint: "You'll get an organizer desk and a link to share.",
    validate: () => null,
  },
];

export function CreateRoom() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [stepIndex, setStepIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const step = steps[stepIndex];
  const set = (patch: Partial<Draft>) => {
    setError(null);
    setDraft((d) => ({ ...d, ...patch }));
  };

  const budget = draft.budgetAmount.trim()
    ? { amount: Math.max(0, Math.round(Number(draft.budgetAmount) || 0)), currency: draft.currency }
    : null;

  const next = async () => {
    const problem = step.validate(draft);
    if (problem) return setError(problem);
    if (stepIndex < steps.length - 1) {
      setStepIndex((i) => i + 1);
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ code: string; adminKey: string }>("/api/rooms", {
        name: draft.name,
        budget,
        note: draft.note,
        players: draft.players,
        dates: draft.dates,
      });
      rememberAdminKey(res.code, res.adminKey);
      router.push(`/r/${res.code}/admin?new=1`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  let body: ReactNode = null;
  if (step.id === "room") {
    body = (
      <div className="grid gap-5">
        <Field label="Room name" htmlFor="room-name">
          <input
            id="room-name"
            className="field text-lg"
            value={draft.name}
            maxLength={60}
            placeholder="Rooftop crew 2026"
            onChange={(e) => set({ name: e.target.value })}
            autoFocus
          />
        </Field>
        <div className="grid grid-cols-[1fr_120px] gap-3">
          <Field label="Gift budget (optional)" htmlFor="budget">
            <input
              id="budget"
              className="field"
              inputMode="numeric"
              value={draft.budgetAmount}
              placeholder="30"
              onChange={(e) => set({ budgetAmount: e.target.value.replace(/[^\d]/g, "").slice(0, 6) })}
            />
          </Field>
          <Field label="Currency" htmlFor="currency">
            <select id="currency" className="field" value={draft.currency} onChange={(e) => set({ currency: e.target.value })}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Note for everyone (optional)" htmlFor="note">
          <textarea
            id="note"
            className="field min-h-24 resize-y"
            maxLength={400}
            value={draft.note}
            placeholder="Handmade gifts get bonus points. Swap happens after dinner."
            onChange={(e) => set({ note: e.target.value })}
          />
        </Field>
      </div>
    );
  } else if (step.id === "guests") {
    body = <GuestListEditor names={draft.players} onChange={(players) => set({ players })} />;
  } else if (step.id === "dates") {
    body = <DatesFields value={draft.dates} onChange={(dates) => set({ dates })} />;
  } else if (step.id === "seal") {
    body = (
      <div className="grid gap-4 text-frost">
        <p className="leading-relaxed text-frost-dim">
          After you create the room, you&apos;ll land on your organizer desk. From there you can share the link, add late guests and seal the draw when everyone&apos;s in.
        </p>
        <ul className="grid gap-2.5">
          <li className="flex gap-3">
            <SealCheckIcon size={22} className="shrink-0 text-gold" />
            <span>
              <strong>{draft.players.length} guests</strong> on the list
            </span>
          </li>
          {budget ? (
            <li className="flex gap-3">
              <SealCheckIcon size={22} className="shrink-0 text-gold" />
              <span>
                Budget of <strong>{formatBudget(budget)}</strong> per gift
              </span>
            </li>
          ) : null}
          {draft.dates.exchangeAt ? (
            <li className="flex gap-3">
              <SealCheckIcon size={22} className="shrink-0 text-gold" />
              <span>
                Gift swap on <strong>{formatMoment(draft.dates.exchangeAt)}</strong>
              </span>
            </li>
          ) : null}
          {draft.dates.drawAt ? (
            <li className="flex gap-3">
              <SealCheckIcon size={22} className="shrink-0 text-gold" />
              <span>
                The draw seals itself on <strong>{formatMoment(draft.dates.drawAt)}</strong>
              </span>
            </li>
          ) : null}
          <li className="flex gap-3">
            <SealCheckIcon size={22} className="shrink-0 text-gold" />
            <span>Each guest locks their own name with a private PIN</span>
          </li>
        </ul>
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-[1120px] gap-8 px-5 pb-24 pt-4 sm:px-8 lg:grid-cols-[1fr_360px] lg:gap-10">
      <section className="panel p-6 sm:p-9">
        <ol className="mb-8 flex flex-wrap gap-2" aria-label="Steps">
          {steps.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                disabled={i > stepIndex}
                onClick={() => setStepIndex(i)}
                aria-current={i === stepIndex ? "step" : undefined}
                className={`label rounded-full px-3 py-1.5 text-[11px] transition-colors ${
                  i === stepIndex
                    ? "bg-gold text-pine-950"
                    : i < stepIndex
                      ? "bg-frost/10 text-frost hover:bg-frost/20"
                      : "bg-transparent text-frost-dim/70 ring-1 ring-frost/15"
                }`}
              >
                {i + 1}. {s.short}
              </button>
            </li>
          ))}
        </ol>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step.id}
            initial={reduce ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="display text-[clamp(2.4rem,5vw,3.4rem)] text-frost">{step.title}</h1>
            <p className="mt-2 text-frost-dim">{step.hint}</p>
            <div className="mt-8">{body}</div>
          </motion.div>
        </AnimatePresence>

        {error ? (
          <p role="alert" className="mt-6 rounded-xl bg-wax/15 px-4 py-3 text-sm text-wax-light ring-1 ring-wax/40">
            {error}
          </p>
        ) : null}

        <div className="mt-10 flex items-center justify-between gap-3">
          {stepIndex > 0 ? (
            <button type="button" className="btn btn-ghost" onClick={() => setStepIndex((i) => i - 1)}>
              <ArrowLeftIcon size={18} />
              Back
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="btn btn-wax px-6" onClick={next} disabled={busy}>
            {stepIndex === steps.length - 1 ? (busy ? "Creating…" : "Create the room") : "Continue"}
            {stepIndex < steps.length - 1 ? <ArrowRightIcon size={18} weight="bold" /> : null}
          </button>
        </div>
      </section>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <ParcelPreview draft={draft} budgetLabel={formatBudget(budget)} />
      </aside>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-frost">
        {label}
      </label>
      {children}
    </div>
  );
}

function ParcelPreview({ draft, budgetLabel }: { draft: Draft; budgetLabel: string | null }) {
  return (
    <div className="airmail rotate-[1deg]">
      <div className="paper p-6">
        <p className="label text-[10px] text-ink-dim">Room preview</p>
        <p className="display mt-2 break-words text-[2.2rem] text-ink">{draft.name.trim() || "Your room"}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 border-y border-dashed border-ink/25 py-4 font-mono text-[13px]">
          <div>
            <p className="text-ink-dim">Guests</p>
            <p className="text-lg font-bold text-ink">{draft.players.length}</p>
          </div>
          <div>
            <p className="text-ink-dim">Budget</p>
            <p className="text-lg font-bold text-ink">{budgetLabel ?? "None set"}</p>
          </div>
        </div>
        {draft.dates.exchangeAt ? (
          <p className="mt-4 font-mono text-[13px] text-ink-dim">
            Swap: <span className="font-bold text-ink">{formatMoment(draft.dates.exchangeAt)}</span>
          </p>
        ) : null}
        {draft.players.length ? (
          <p className="mt-4 text-sm leading-relaxed text-ink-dim">{draft.players.join(", ")}</p>
        ) : (
          <p className="mt-4 text-sm text-ink-dim">Guests you add show up here.</p>
        )}
        {draft.note.trim() ? <p className="script mt-4 text-base leading-[1.8] text-ink">{draft.note}</p> : null}
      </div>
    </div>
  );
}
