import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./Logo";

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="mx-auto flex h-[72px] w-full max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-8">
      <Logo />
      <nav className="flex items-center gap-2 sm:gap-3">
        {children ?? (
          <>
            <Link href="/#how" className="hidden rounded-lg px-3 py-2 text-sm text-frost-dim transition-colors hover:text-frost sm:block">
              How it works
            </Link>
            <Link href="/new" className="btn btn-wax btn-sm">
              Start a draw
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
