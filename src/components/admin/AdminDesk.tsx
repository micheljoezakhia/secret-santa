"use client";

import { ArrowRightIcon, SealCheckIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { ConfirmModal, type ConfirmRequest } from "@/components/ui/ConfirmModal";
import { api, ApiFailure, forgetAdminKey, recallAdminKey, rememberAdminKey } from "@/lib/api";
import type { AdminAction } from "@/lib/schemas";
import type { AdminView } from "@/lib/types";
import { DatesPanel } from "./DatesPanel";
import { DrawPanel } from "./DrawPanel";
import { GuestPanel } from "./GuestPanel";
import { RoomDetailsPanel } from "./RoomDetailsPanel";
import { SharePanel } from "./SharePanel";

type State = { status: "loading" } | { status: "denied"; message: string } | { status: "ready"; data: AdminView };

export function AdminDesk({ code }: { code: string }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [welcome, setWelcome] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  const load = useCallback(async () => {
    const data = await api<AdminView>(`/api/rooms/${code}/admin`);
    setState({ status: "ready", data });
  }, [code]);

  useEffect(() => {
    let cancelled = false;
    // The organizer link carries its key in the #fragment, which never reaches server logs.
    const fromHash = new URLSearchParams(window.location.hash.slice(1)).get("key");
    if (fromHash) {
      rememberAdminKey(code, fromHash);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    const isNew = new URLSearchParams(window.location.search).has("new");

    (async () => {
      try {
        try {
          await load();
        } catch (e) {
          const stored = recallAdminKey(code);
          if ((e as ApiFailure).status !== 403 || !stored) throw e;
          try {
            await api(`/api/rooms/${code}/admin/session`, { key: stored });
          } catch (err) {
            forgetAdminKey(code);
            throw err;
          }
          await load();
        }
        setWelcome(isNew);
      } catch (e) {
        if (!cancelled) setState({ status: "denied", message: (e as Error).message });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, load]);

  const act = useCallback(
    async (action: AdminAction) => {
      const data = await api<AdminView>(`/api/rooms/${code}/admin`, action);
      setState({ status: "ready", data });
      return data;
    },
    [code],
  );

  if (state.status === "loading") {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 pt-6 sm:px-8" aria-busy="true">
          <div className="skeleton h-4 w-40" />
          <div className="skeleton mt-4 h-16 w-2/3 max-w-xl" />
          <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_380px]">
            <div className="skeleton h-96" />
            <div className="skeleton h-96" />
          </div>
        </main>
      </>
    );
  }

  if (state.status === "denied") {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto w-full max-w-[640px] flex-1 px-5 pb-24 pt-10 sm:px-8">
          <h1 className="display text-[clamp(2.4rem,6vw,3.6rem)] text-frost">Organizers only</h1>
          <p className="mt-3 text-lg text-frost-dim">{state.message}</p>
          <p className="mt-3 text-frost-dim">Open the organizer link you saved when you created the room, on this device.</p>
          <Link href={`/r/${code}`} className="btn btn-ghost mt-8">
            Go to the guest view
          </Link>
        </main>
      </>
    );
  }

  const { data } = state;
  return (
    <>
      <SiteHeader>
        <Link href={`/r/${code}`} className="btn btn-ghost btn-sm">
          Guest view
          <ArrowRightIcon size={15} />
        </Link>
      </SiteHeader>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 pb-24 pt-6 sm:px-8">
        <p className="label text-[11px] text-gold">Organizer desk</p>
        <h1 className="display mt-2 break-words text-[clamp(2.6rem,6.5vw,4.6rem)] text-frost">{data.room.name}</h1>

        {welcome ? (
          <div className="mt-6 flex gap-4 rounded-2xl bg-gold/10 p-5 ring-1 ring-gold/30">
            <SealCheckIcon size={28} weight="duotone" className="shrink-0 text-gold" />
            <div>
              <p className="font-semibold text-frost">Your room is ready.</p>
              <p className="mt-1 text-frost-dim">
                Copy your organizer link from the Invite everyone panel and keep it private. It&apos;s the only way to manage this room from another device.
              </p>
            </div>
          </div>
        ) : null}

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[1fr_390px]">
          <div className="grid gap-6">
            <DrawPanel data={data} act={act} confirm={setConfirm} />
            <GuestPanel
              players={data.players}
              act={act}
              confirm={setConfirm}
              drawn={!!data.room.draw}
              extraStatus={data.room.draw ? (p) => (p.opened ? ", envelope opened" : ", envelope still sealed") : undefined}
              addNotice={
                data.room.draw
                  ? "The draw has already happened. Each new guest is slipped in: one random person gets them as a new match (they'll be told), everyone else keeps theirs."
                  : undefined
              }
            />
          </div>
          <div className="grid gap-6">
            <SharePanel code={code} roomName={data.room.name} />
            <DatesPanel key={`dates-${data.room.code}`} dates={data.room.dates} drawn={!!data.room.draw} act={act} />
            <RoomDetailsPanel key={data.room.code} room={data.room} act={act} />
          </div>
        </div>
      </main>

      <ConfirmModal request={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}
