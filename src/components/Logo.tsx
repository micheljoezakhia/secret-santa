import Link from "next/link";
import { WaxSeal } from "./postal/WaxSeal";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5" aria-label="Sealed Santa home">
      <WaxSeal size={36} mark="S" className="transition-transform duration-300 group-hover:-rotate-12" />
      <span className="display text-[22px] leading-none tracking-wide text-frost">Sealed Santa</span>
    </Link>
  );
}
