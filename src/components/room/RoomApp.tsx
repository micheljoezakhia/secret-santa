"use client";

import { ArrowRightIcon, SignOutIcon, TreeEvergreenIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { JoinForm } from "@/components/JoinForm";
import { SiteHeader } from "@/components/SiteHeader";
import { SealedEnvelope } from "@/components/postal/SealedEnvelope";
import { Stamp } from "@/components/postal/Stamp";
import { api } from "@/lib/api";
import { formatMoment } from "@/lib/dates";
import { formatBudget } from "@/lib/format";
import type { RoomView } from "@/lib/types";
import { DatesCard } from "./Countdown";
import { GiftTally } from "./GiftTally";
import { GuessCard } from "./GuessCard";
import { MatchCard, SantaProgress } from "./MatchCard";
import { RevealSection } from "./RevealSection";
import { SantaMail } from "./SantaMail";
import { useRoom } from "./useRoom";
import { WhoAreYou } from "./WhoAreYou";
import { WishlistEditor } from "./WishlistEditor";

export function RoomApp({ code }: { code: string }) {
  const { state, reload, setView } = useRoom(code);

  if (state.status === "loading") return <RoomSkeleton />;

  if (state.status === "error") {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto w-full max-w-[640px] flex-1 px-5 pb-24 pt-10 sm:px-8">
          <h1 className="display text-[clamp(2.4rem,6vw,3.6rem)] text-frost">
            {state.httpStatus === 404 ? "Return to sender" : "The mail is delayed"}
          </h1>
          <p className="mt-3 text-lg text-frost-dim">{state.message}</p>
          {state.httpStatus === 404 ? (
            <JoinForm className="mt-8 max-w-sm" />
          ) : (
            <button type="button" className="btn btn-ghost mt-8" onClick={() => void reload()}>
              Try again
            </button>
          )}
        </main>
      </>
    );
  }

  const view = state.view;
  return (
    <>
      <SiteHeader>
        <span className="label hidden rounded-full bg-frost/5 px-3 py-1.5 text-[11px] text-frost-dim ring-1 ring-frost/15 sm:block">
          Room {view.code}
        </span>
        {view.me ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={async () => {
              await api(`/api/rooms/${view.code}/leave`, {});
              void reload();
            }}
          >
            <SignOutIcon size={16} />
            Sign out
          </button>
        ) : null}
      </SiteHeader>

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-5 pb-24 pt-6 sm:px-8">
        <RoomTitle view={view} />

        {view.isAdmin ? (
          <Link
            href={`/r/${view.code}/admin`}
            className="mt-6 flex items-center justify-between gap-4 rounded-2xl bg-gold/10 px-5 py-4 text-frost ring-1 ring-gold/30 transition-colors hover:bg-gold/15"
          >
            <span>You&apos;re the organizer of this room.</span>
            <span className="flex shrink-0 items-center gap-2 font-semibold text-gold">
              Organizer desk <ArrowRightIcon size={16} weight="bold" />
            </span>
          </Link>
        ) : null}

        {view.reveal && view.draw ? <RevealSection view={view} /> : null}

        {view.me ? <PlayerHome view={view} onView={setView} /> : <WhoAreYou view={view} onEntered={() => void reload()} />}
      </main>
    </>
  );
}

function RoomTitle({ view }: { view: RoomView }) {
  const budget = formatBudget(view.budget);
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
      <div>
        <p className="label text-[11px] text-gold">Room {view.code}</p>
        <h1 className="display mt-2 break-words text-[clamp(2.8rem,7vw,5rem)] text-frost">{view.name}</h1>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-frost/5 px-3 py-1.5 text-frost ring-1 ring-frost/15">{view.players.length} guests</span>
          {budget ? <span className="rounded-full bg-frost/5 px-3 py-1.5 text-frost ring-1 ring-frost/15">Budget {budget}</span> : null}
          {view.dates.exchangeAt ? (
            <span className="rounded-full bg-frost/5 px-3 py-1.5 text-frost ring-1 ring-frost/15">Swap {formatMoment(view.dates.exchangeAt, false)}</span>
          ) : null}
        </div>
      </div>
      {view.note ? (
        <div className="paper max-w-sm rotate-[1.2deg] px-5 py-4">
          <p className="label text-[10px] text-ink-dim">From the organizer</p>
          <p className="script mt-1 text-[15px] leading-[1.9] text-ink">{view.note}</p>
        </div>
      ) : null}
    </div>
  );
}

function PlayerHome({ view, onView }: { view: RoomView; onView: (v: RoomView) => void }) {
  const me = view.me!;
  const joined = view.players.filter((p) => p.claimed).length;
  const budget = formatBudget(view.budget);
  const waiting = me.envelope === "waiting";

  return (
    <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-14">
      <section>
        <h2 className="display text-[clamp(2.2rem,5vw,3.2rem)] text-frost">Hi {me.name}</h2>
        {me.matchChanged ? (
          <p className="mt-3 max-w-[52ch] rounded-xl bg-gold/10 px-4 py-3 text-frost ring-1 ring-gold/30">
            The guest list changed after the draw, so you have a new envelope. Open it to see who you&apos;re shopping for now.
          </p>
        ) : null}
        <div className="mt-8">
          <SealedEnvelope
            key={view.draw?.commitment ?? "waiting"}
            addressee={`For ${me.name}`}
            subline={view.draw ? `Draw No. ${view.draw.number}` : `Room ${view.code}`}
            sealMark={me.name.trim()[0]?.toUpperCase() ?? "S"}
            disabled={waiting}
            initiallyOpen={me.envelope === "opened"}
            hint={
              waiting ? (
                <p className="text-frost-dim">
                  {view.dates.drawAt
                    ? `Your envelope gets sealed automatically on ${formatMoment(view.dates.drawAt)}, or sooner if the organizer runs the draw.`
                    : "Your envelope gets sealed when the organizer runs the draw."}
                </p>
              ) : undefined
            }
            corner={<Stamp className="w-[64px] rotate-[5deg]" icon={<TreeEvergreenIcon size={18} weight="fill" />} value="25" />}
            onOpen={async () => {
              const next = await api<RoomView>(`/api/rooms/${view.code}/me`, { action: "open" });
              onView(next);
              return true;
            }}
            letter={
              <div className="flex h-full flex-col items-center px-4 pt-[7%] text-center">
                <p className="label text-[10px] text-ink-dim">{view.name}</p>
                <p className="mt-2 text-sm text-ink-dim">You are the Secret Santa for</p>
                <p className="script mt-1 max-w-full truncate text-[clamp(28px,7.5vw,44px)] leading-[1.4] text-wax">{me.match?.name ?? ""}</p>
                <p className="mt-1 text-xs text-ink-dim">{budget ? `Spend about ${budget}. ` : ""}Keep it secret.</p>
              </div>
            }
          />
        </div>
        {me.match ? (
          <div className="mt-12">
            <MatchCard view={view} onView={onView} />
          </div>
        ) : null}
        {view.draw ? (
          <div className="mt-12">
            <SantaMail key={view.draw.number} view={view} />
          </div>
        ) : null}
        <div className="mt-12">
          <WishlistEditor view={view} onView={onView} />
        </div>
      </section>

      <aside className="grid content-start gap-10">
        <SantaProgress view={view} />
        <GuessCard view={view} onView={onView} />
        <DatesCard view={view} />
        <div>
          <h3 className="display text-[1.8rem] text-frost">Who&apos;s here</h3>
          <p className="mt-1 text-sm text-frost-dim">
            {joined} of {view.players.length} have locked their name
          </p>
          <ul className="mt-5 grid gap-2">
            {view.players.map((p) => (
              <li key={p.id} className="flex items-center justify-between rounded-xl bg-frost/[0.04] px-4 py-3 ring-1 ring-frost/10">
                <span className={p.id === me.id ? "font-semibold text-frost" : "text-frost"}>
                  {p.name}
                  {p.id === me.id ? <span className="ml-2 text-xs text-gold">you</span> : null}
                </span>
                <span className="text-xs text-frost-dim">
                  {view.draw ? (p.opened ? "Opened" : p.claimed ? "Sealed" : "Not joined") : p.claimed ? "Joined" : "Not yet"}
                </span>
              </li>
            ))}
          </ul>
          {view.giftProgress ? <GiftTally className="mt-4" progress={view.giftProgress} total={view.players.length} /> : null}
        </div>
      </aside>
    </div>
  );
}

function RoomSkeleton() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1120px] flex-1 px-5 pt-6 sm:px-8" aria-busy="true" aria-label="Loading room">
        <div className="skeleton h-4 w-32" />
        <div className="skeleton mt-4 h-16 w-3/4 max-w-xl" />
        <div className="mt-5 flex gap-2">
          <div className="skeleton h-8 w-24 rounded-full" />
          <div className="skeleton h-8 w-28 rounded-full" />
        </div>
        <div className="skeleton mt-14 aspect-[10/7] w-full max-w-[460px]" />
      </main>
    </>
  );
}
