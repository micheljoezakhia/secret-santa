import { GiftIcon, HandHeartIcon, ShoppingBagIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { GIFT_STEPS, type GiftProgress, type GiftStatus } from "@/lib/types";

const icons: Record<GiftStatus, ReactNode> = {
  bought: <ShoppingBagIcon size={18} />,
  wrapped: <GiftIcon size={18} />,
  given: <HandHeartIcon size={18} />,
};

/** Room-wide gift totals. Never per guest, so nobody can match a Santa to a giftee. */
export function GiftTally({ progress, total, className = "" }: { progress: GiftProgress; total: number; className?: string }) {
  return (
    <dl className={`grid grid-cols-3 gap-2 ${className}`} aria-label="Gifts across the room">
      {GIFT_STEPS.map((s) => (
        <div key={s.id} className="rounded-xl bg-frost/[0.04] px-3 py-2.5 ring-1 ring-frost/10">
          <dt className="flex items-center gap-1.5 text-xs text-frost-dim">
            <span className="text-gold">{icons[s.id]}</span>
            {s.label}
          </dt>
          <dd className="mt-1 font-mono text-sm text-frost">
            <span className="text-lg font-bold">{progress[s.id]}</span>
            <span className="text-frost-dim">/{total}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
