import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminDesk } from "@/components/admin/AdminDesk";

export const metadata: Metadata = { title: "Organizer desk", robots: { index: false } };

export default function AdminPage({ params }: PageProps<"/r/[code]/admin">) {
  return (
    <Suspense fallback={null}>
      <AdminLoader params={params} />
    </Suspense>
  );
}

async function AdminLoader({ params }: { params: PageProps<"/r/[code]/admin">["params"] }) {
  const { code } = await params;
  return <AdminDesk code={decodeURIComponent(code).toUpperCase()} />;
}
