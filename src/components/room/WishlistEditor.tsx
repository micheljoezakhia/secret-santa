"use client";

import { LinkSimpleIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { api } from "@/lib/api";
import type { RoomView, Wish } from "@/lib/types";

const MAX_WISHES = 8;

export function hostOf(link: string) {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return link;
  }
}

/** The guest's own wishlist. Every change saves right away. */
export function WishlistEditor({ view, onView }: { view: RoomView; onView: (v: RoomView) => void }) {
  const reduce = useReducedMotion();
  const wishes = view.me?.wishes ?? [];
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [showLink, setShowLink] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (next: Wish[]) => {
    setBusy(true);
    setError(null);
    try {
      onView(await api<RoomView>(`/api/rooms/${view.code}/me`, { action: "setWishes", wishes: next }));
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async () => {
    const t = text.trim();
    if (!t) return setError("Write the wish first.");
    let l = link.trim() || null;
    if (l && !/^https?:\/\//i.test(l)) l = `https://${l}`;
    if (await save([...wishes, { text: t, link: l }])) {
      setText("");
      setLink("");
      setShowLink(false);
    }
  };

  return (
    <section className="panel p-6 sm:p-7" aria-labelledby="my-wishes-title">
      <h3 id="my-wishes-title" className="display text-[1.9rem] text-frost">
        Your wishlist
      </h3>
      <p className="mt-1 text-sm text-frost-dim">Only your Secret Santa can read it. Add ideas, sizes, or things you definitely don&apos;t want.</p>

      {wishes.length ? (
        <ul className="mt-5 grid gap-2">
          <AnimatePresence initial={false}>
            {wishes.map((w, i) => (
              <motion.li
                key={`${i}:${w.text}`}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: 16 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-start justify-between gap-3 rounded-xl bg-frost/[0.04] px-4 py-3 ring-1 ring-frost/10"
              >
                <div className="min-w-0">
                  <p className="break-words text-frost">{w.text}</p>
                  {w.link ? (
                    <a href={w.link} target="_blank" rel="noopener noreferrer nofollow" className="mt-0.5 inline-flex items-center gap-1 text-sm text-gold hover:underline">
                      <LinkSimpleIcon size={14} />
                      {hostOf(w.link)}
                    </a>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="-mr-1 shrink-0 rounded-lg p-1.5 text-frost-dim transition-colors hover:bg-frost/10 hover:text-frost disabled:opacity-50"
                  aria-label={`Remove "${w.text}"`}
                  disabled={busy}
                  onClick={() => void save(wishes.filter((_, j) => j !== i))}
                >
                  <XIcon size={16} />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : null}

      {wishes.length < MAX_WISHES ? (
        <form
          className="mt-5 grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <label htmlFor="wish-text" className="text-sm font-semibold text-frost">
            {wishes.length ? "Add another wish" : "Add your first wish"}
          </label>
          <div className="flex gap-2">
            <input
              id="wish-text"
              className="field"
              value={text}
              maxLength={120}
              placeholder="Warm socks, size 42"
              onChange={(e) => {
                setText(e.target.value);
                setError(null);
              }}
            />
            <button type="submit" className="btn btn-ghost shrink-0" disabled={busy} aria-label="Add wish">
              <PlusIcon size={18} weight="bold" />
              <span className="hidden sm:inline">Add</span>
            </button>
          </div>
          {showLink ? (
            <>
              <label htmlFor="wish-link" className="sr-only">
                Link (optional)
              </label>
              <input
                id="wish-link"
                className="field text-sm"
                value={link}
                maxLength={300}
                inputMode="url"
                placeholder="https://… (optional)"
                onChange={(e) => setLink(e.target.value)}
              />
            </>
          ) : (
            <button type="button" className="justify-self-start text-sm text-frost-dim underline-offset-4 hover:text-frost hover:underline" onClick={() => setShowLink(true)}>
              + Add a link
            </button>
          )}
        </form>
      ) : (
        <p className="mt-4 text-sm text-frost-dim">That&apos;s the maximum of {MAX_WISHES} wishes. Remove one to add another.</p>
      )}

      {error ? (
        <p role="alert" className="mt-3 text-sm text-wax-light">
          {error}
        </p>
      ) : null}
    </section>
  );
}
