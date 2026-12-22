import type { Metadata } from "next";
import { CreateRoom } from "@/components/create/CreateRoom";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = { title: "Start a draw" };

export default function NewRoomPage() {
  return (
    <>
      <SiteHeader>
        <span className="label hidden text-[11px] text-frost-dim sm:block">New room</span>
      </SiteHeader>
      <main className="flex-1">
        <CreateRoom />
      </main>
    </>
  );
}
