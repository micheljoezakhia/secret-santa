import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-frost/10">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-4 px-5 py-8 text-sm text-frost-dim sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo />
        <p>Made for long December evenings.</p>
      </div>
    </footer>
  );
}
