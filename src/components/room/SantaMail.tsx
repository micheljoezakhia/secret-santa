"use client";

import { EnvelopeSimpleIcon, PaperPlaneTiltIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { MailMessage, MailView, RoomView } from "@/lib/types";

type Thread = "giftee" | "santa";
const POLL_MS = 12_000;

const seenKey = (code: string, drawNo: number, t: Thread) => `sealed-santa:mail-seen:${code}:${drawNo}:${t}`;
const theirs = (m: MailMessage[]) => m.filter((x) => !x.mine).length;

function time(iso: string) {
  return new Intl.DateTimeFormat(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

/** Anonymous letters: with the person you drew, and with your own Secret Santa. */
export function SantaMail({ view }: { view: RoomView }) {
  const reduce = useReducedMotion();
  const drawNo = view.draw?.number ?? 0;
  const [mail, setMail] = useState<MailView | null>(null);
  const [picked, setThread] = useState<Thread>(view.me?.match ? "giftee" : "santa");
  // a redraw can take the giftee thread away while it's selected
  const thread: Thread = picked === "giftee" && !view.me?.match ? "santa" : picked;
  const [seen, setSeen] = useState<Record<Thread, number>>({ giftee: 0, santa: 0 });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);

  const load = useCallback(async () => {
    try {
      setMail(await api<MailView>(`/api/rooms/${view.code}/mail`));
    } catch {
      /* keep the last copy; the next poll retries */
    }
  }, [view.code]);

  // first load + poll while the tab is visible
  useEffect(() => {
    const first = window.setTimeout(() => {
      setSeen({
        giftee: Number(localStorage.getItem(seenKey(view.code, drawNo, "giftee")) ?? 0),
        santa: Number(localStorage.getItem(seenKey(view.code, drawNo, "santa")) ?? 0),
      });
      void load();
    }, 0);
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [load, view.code, drawNo, view.me?.match?.id]);

  const active = thread === "giftee" ? mail?.toGiftee : mail?.fromSanta;
  const messages = active?.messages ?? [];
  const activeTheirs = theirs(messages);

  // the open thread counts as read; keep the list scrolled to the newest letter
  useEffect(() => {
    if (!mail) return;
    localStorage.setItem(seenKey(view.code, drawNo, thread), String(activeTheirs));
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [mail, thread, activeTheirs, view.code, drawNo]);

  if (!view.draw || !view.me) return null;

  const unread = (t: Thread) => {
    if (t === thread) return 0;
    const list = t === "giftee" ? mail?.toGiftee?.messages : mail?.fromSanta?.messages;
    return list ? Math.max(0, theirs(list) - seen[t]) : 0;
  };

  const choose = (t: Thread) => {
    const list = t === "giftee" ? mail?.toGiftee?.messages : mail?.fromSanta?.messages;
    setSeen((s) => ({ ...s, [t]: list ? theirs(list) : 0 }));
    setThread(t);
    setError(null);
  };

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    setError(null);
    try {
      setMail(await api<MailView>(`/api/rooms/${view.code}/mail`, { thread, text: body }));
      setText("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const gifteeName = mail?.toGiftee?.name ?? view.me.match?.name ?? null;
  const tabs: { id: Thread; label: string; disabled: boolean }[] = [
    { id: "giftee", label: gifteeName ? `To ${gifteeName}` : "To your giftee", disabled: !view.me.match },
    { id: "santa", label: mail?.fromSanta?.name ? `Santa: ${mail.fromSanta.name}` : "Your Santa", disabled: false },
  ];

  const empty =
    thread === "giftee"
      ? `Ask ${gifteeName ?? "them"} a question or leave a hint. They'll see it signed "Your Secret Santa".`
      : "Your Santa hasn't written yet. You can still write to them, for example your size or a favourite colour.";

  return (
    <section className="panel p-6 sm:p-7" aria-labelledby="mail-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 id="mail-title" className="display flex items-center gap-2 text-[1.9rem] text-frost">
          <EnvelopeSimpleIcon size={26} weight="duotone" className="text-gold" />
          Santa mail
        </h3>
        <div className="flex rounded-xl bg-pine-950/60 p-1 ring-1 ring-frost/10" role="tablist" aria-label="Conversations">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={thread === t.id}
              disabled={t.disabled}
              title={t.disabled ? "Open your envelope first" : undefined}
              onClick={() => choose(t.id)}
              className={`relative max-w-[11rem] truncate rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                thread === t.id ? "bg-frost/10 text-frost" : "text-frost-dim hover:text-frost"
              }`}
            >
              {t.label}
              {unread(t.id) ? (
                <span className="ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-wax px-1 text-[11px] text-frost" aria-label={`${unread(t.id)} new`}>
                  {unread(t.id)}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <div role="tabpanel" aria-label={tabs.find((t) => t.id === thread)!.label} className="mt-5">
        {mail == null ? (
          <div className="grid gap-2" aria-busy="true">
            <div className="skeleton h-12 w-3/4" />
            <div className="skeleton ml-auto h-12 w-2/3" />
          </div>
        ) : messages.length === 0 ? (
          <p className="rounded-xl border border-dashed border-frost/20 px-4 py-5 text-sm leading-relaxed text-frost-dim">{empty}</p>
        ) : (
          <ol ref={listRef} className="grid max-h-[360px] gap-3 overflow-y-auto pr-1" aria-live="polite">
            <AnimatePresence initial={false}>
              {messages.map((m) => (
                <motion.li
                  key={m.id}
                  initial={reduce ? false : { opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className={`max-w-[85%] ${m.mine ? "justify-self-end" : "justify-self-start"}`}
                >
                  <div
                    className={
                      m.mine
                        ? "rounded-2xl rounded-br-md bg-gold/15 px-4 py-2.5 text-frost ring-1 ring-gold/30"
                        : "paper rounded-2xl rounded-bl-md px-4 py-2.5 text-ink"
                    }
                  >
                    {!m.mine ? (
                      <p className="label text-[10px] text-wax-deep">{thread === "santa" ? (mail?.fromSanta?.name ?? "Your Secret Santa") : gifteeName}</p>
                    ) : null}
                    <p className="whitespace-pre-wrap break-words leading-relaxed">{m.text}</p>
                  </div>
                  <p className={`mt-1 text-[11px] text-frost-dim ${m.mine ? "text-right" : ""}`}>{time(m.at)}</p>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
        )}
      </div>

      <form
        className="mt-5 grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <label htmlFor="mail-text" className="sr-only">
          {thread === "giftee" ? `Message to ${gifteeName ?? "your giftee"}` : "Message to your Secret Santa"}
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="mail-text"
            rows={2}
            maxLength={500}
            className="field min-h-[52px] resize-none"
            placeholder={thread === "giftee" ? "Any allergies I should know about?" : "I'm a medium, and I love green."}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
          />
          <button type="submit" className="btn btn-wax h-[52px] shrink-0 px-4" disabled={busy || !text.trim()} aria-label="Send">
            <PaperPlaneTiltIcon size={20} weight="fill" />
          </button>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-wax-light">
            {error}
          </p>
        ) : (
          <p className="text-xs text-frost-dim">
            {thread === "giftee" ? "Signed “Your Secret Santa”, never with your name." : "Your Santa already knows you’re their giftee."} Enter sends, Shift+Enter adds a line.
          </p>
        )}
      </form>
    </section>
  );
}
