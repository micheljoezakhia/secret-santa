import { Suspense } from "react";
import { RoomApp } from "@/components/room/RoomApp";

export default function RoomPage({ params }: PageProps<"/r/[code]">) {
  return (
    <Suspense fallback={null}>
      <RoomLoader params={params} />
    </Suspense>
  );
}

async function RoomLoader({ params }: { params: PageProps<"/r/[code]">["params"] }) {
  const { code } = await params;
  return <RoomApp code={decodeURIComponent(code).toUpperCase()} />;
}
