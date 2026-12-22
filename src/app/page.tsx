import {
  ArrowRightIcon,
  CalendarPlusIcon,
  ChatCircleDotsIcon,
  GiftIcon,
  ShuffleIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { JoinForm } from "@/components/JoinForm";
import { DemoEnvelope } from "@/components/landing/DemoEnvelope";
import { Reveal } from "@/components/Reveal";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { WaxSeal } from "@/components/postal/WaxSeal";

const route = [
  {
    title: "Write the guest list",
    body: "Add everyone's name. Couples or housemates who shouldn't draw each other can be kept apart.",
  },
  {
    title: "Share one link",
    body: "Friends join with the link, a QR code or the 8-character room code, then lock their name with a PIN.",
  },
  {
    title: "Seal the draw",
    body: "One tap shuffles everyone with a cryptographic random generator. Nobody draws themselves, and nobody sees the list.",
  },
  {
    title: "Open your envelope",
    body: "Press and hold your seal to see who you're shopping for, along with their wishlist.",
  },
];

const chain = ["Y", "K", "N", "E", "M", "J"];

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-[1240px] items-center gap-12 px-5 pb-20 pt-6 sm:px-8 lg:min-h-[calc(100dvh-72px)] lg:grid-cols-[1.08fr_0.92fr] lg:gap-10 lg:pb-16 lg:pt-4">
          <div className="max-w-[660px]">
            <h1 className="display text-[clamp(3.1rem,7.2vw,6.1rem)] text-frost">
              Secret Santa,
              <br />
              sealed in <span className="text-wax-light">wax.</span>
            </h1>
            <p className="mt-6 max-w-[34ch] text-lg leading-relaxed text-frost-dim sm:text-xl">
              Add your people, share one link, and everyone opens a sealed envelope. Not even the organizer can peek.
            </p>
            <div className="mt-9 flex flex-col gap-5 sm:flex-row sm:items-end">
              <Link href="/new" className="btn btn-wax px-6 py-4 text-base">
                Start a draw
                <ArrowRightIcon size={18} weight="bold" />
              </Link>
              <JoinForm className="w-full max-w-[340px] -rotate-1" />
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[480px] lg:mt-8">
            <DemoEnvelope />
          </div>
        </section>

        {/* How it works: a real sequence, drawn as a mail route */}
        <section id="how" className="relative scroll-mt-10 border-y border-frost/10 bg-pine-950/40 py-20 sm:py-24">
          <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
            <Reveal>
              <h2 className="display text-[clamp(2.4rem,5vw,3.6rem)] text-frost">How the draw works</h2>
            </Reveal>

            <ol className="relative mt-14 grid gap-12 md:grid-cols-4 md:gap-8">
              <span
                aria-hidden
                className="absolute left-[27px] top-2 h-[calc(100%-1rem)] border-l-2 border-dashed border-gold/35 md:left-0 md:top-[27px] md:h-0 md:w-full md:border-l-0 md:border-t-2"
              />
              {route.map((stop, i) => (
                <Reveal as="li" key={stop.title} delay={i * 0.08} className="relative grid grid-cols-[56px_1fr] gap-5 md:block">
                  <span className="relative grid size-14 place-items-center rounded-full border-2 border-gold/70 bg-pine-900 font-mono text-xl font-bold text-gold shadow-[0_0_0_6px_var(--color-pine-950)]">
                    {i + 1}
                  </span>
                  <div className="md:mt-6">
                    <h3 className="display text-[1.9rem] text-frost">{stop.title}</h3>
                    <p className="mt-2 max-w-[32ch] leading-relaxed text-frost-dim">{stop.body}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* Fairness */}
        <section className="mx-auto grid w-full max-w-[1240px] items-center gap-14 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1fr] lg:py-32">
          <Reveal>
            <h2 className="display text-[clamp(2.6rem,6vw,4.6rem)] text-frost">
              No hat.
              <br />
              No pattern.
              <br />
              <span className="text-gold">No peeking.</span>
            </h2>
            <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-frost-dim">
              Names are shuffled on the server with the cryptographic random generator built into Node.js, the same kind used to make passwords. Redraw, or make a new room with the same people, and you won’t get the same pairs again.
            </p>
            <ul className="mt-8 grid max-w-[46ch] gap-3 text-frost">
              {[
                "Nobody can draw themselves, and couples can be kept apart",
                "A redraw never repeats the previous result",
                "Each draw gets a fingerprint you can check at the reveal",
              ].map((line) => (
                <li key={line} className="flex gap-3">
                  <ShuffleIcon size={20} className="mt-0.5 shrink-0 text-gold" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.1} className="relative mx-auto w-full max-w-[470px]">
            <div className="paper relative rotate-[1.5deg] p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="label text-[11px] text-ink-dim">Draw certificate</p>
                  <p className="display mt-1 text-3xl text-ink">Rooftop crew 2026</p>
                </div>
                <span className="label rounded-[4px] border border-ink/30 px-2 py-1 text-[10px] text-ink-dim">Example</span>
              </div>
              <dl className="mt-6 grid gap-4 border-t border-dashed border-ink/25 pt-5 font-mono text-[13px] text-ink">
                <div className="grid grid-cols-[110px_1fr] gap-3">
                  <dt className="text-ink-dim">Draw</dt>
                  <dd>No. 2, sealed 14 Dec 2026 at 21:08</dd>
                </div>
                <div className="grid grid-cols-[110px_1fr] gap-3">
                  <dt className="text-ink-dim">Shuffle</dt>
                  <dd>crypto.randomInt, Fisher-Yates</dd>
                </div>
                <div className="grid grid-cols-[110px_1fr] gap-3">
                  <dt className="text-ink-dim">Rules kept</dt>
                  <dd>No self-draws, 2 couples apart, 0 pairs repeated from draw 1</dd>
                </div>
                <div className="grid grid-cols-[110px_1fr] gap-3">
                  <dt className="text-ink-dim">Fingerprint</dt>
                  <dd className="break-all text-wax">9f3c1a7e 52bd0c44 e81f6a2d 73c90b15</dd>
                </div>
              </dl>
              <WaxSeal size={64} mark="S" className="absolute -bottom-6 -right-4 rotate-12" />
            </div>
          </Reveal>
        </section>

        {/* Inside every room */}
        <section className="mx-auto w-full max-w-[1240px] px-5 pb-24 sm:px-8 lg:pb-32">
          <Reveal>
            <h2 className="display text-[clamp(2.4rem,5vw,3.6rem)] text-frost">Inside every room</h2>
          </Reveal>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <Reveal className="paper relative overflow-hidden p-7 md:col-span-2 md:p-9">
              <ChatCircleDotsIcon size={30} weight="duotone" className="text-wax" />
              <h3 className="display mt-4 text-[2rem] text-ink">Anonymous Santa mail</h3>
              <p className="mt-2 max-w-[44ch] leading-relaxed text-ink-dim">
                Ask your giftee about sizes or allergies without giving yourself away. They can write back to their mystery Santa.
              </p>
              <div className="mt-7 grid max-w-md gap-2.5 text-[15px]">
                <p className="w-fit max-w-[85%] rounded-[14px_14px_14px_4px] bg-ink px-4 py-2.5 text-paper">
                  Quick one: are you more of a tea or coffee person?
                </p>
                <p className="ml-auto w-fit max-w-[85%] rounded-[14px_14px_4px_14px] bg-paper-dim px-4 py-2.5 text-ink">
                  Coffee, always. Mystery Santa, you’re onto something.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.06} className="relative overflow-hidden rounded-[4px] bg-wax p-7 text-paper md:p-8">
              <GiftIcon size={30} weight="duotone" />
              <h3 className="display mt-4 text-[2rem]">Wishlists that reach the right Santa</h3>
              <p className="mt-2 leading-relaxed text-paper/85">
                Add ideas, links and a firm no. Only the person shopping for you can read it.
              </p>
              <div aria-hidden className="pointer-events-none absolute -bottom-10 -right-10 size-44 rounded-full border-[14px] border-paper/10" />
            </Reveal>

            <Reveal delay={0.04} className="panel relative overflow-hidden p-7 md:p-8">
              <CalendarPlusIcon size={30} weight="duotone" className="text-gold" />
              <h3 className="display mt-4 text-[2rem] text-frost">Countdowns and calendar</h3>
              <p className="mt-2 leading-relaxed text-frost-dim">
                Set the swap day and the reveal. Add both to your calendar in one tap.
              </p>
              <p aria-hidden className="mt-6 flex items-baseline gap-2 font-mono text-gold">
                <span className="display text-6xl">02</span>
                <span className="text-xs uppercase tracking-[0.2em]">days</span>
                <span className="display ml-2 text-6xl">14</span>
                <span className="text-xs uppercase tracking-[0.2em]">hrs</span>
              </p>
            </Reveal>

            <Reveal delay={0.1} className="relative overflow-hidden rounded-[4px] bg-ink p-7 text-paper md:col-span-2 md:p-9">
              <h3 className="display text-[2rem]">The big reveal</h3>
              <p className="mt-2 max-w-[48ch] leading-relaxed text-paper/80">
                When Secret Santa ends, everyone sees the whole chain, and finds out who guessed their Santa right.
              </p>
              <div aria-hidden className="mt-8 flex items-center">
                {chain.map((c, i) => (
                  <div key={c} className="flex items-center">
                    <WaxSeal size={46} mark={c} style={{ transform: `rotate(${(i % 3) * 7 - 7}deg)` }} />
                    {i < chain.length - 1 ? <span className="h-0 w-5 border-t-2 border-dashed border-gold/60 sm:w-10" /> : null}
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Final call */}
        <section className="mx-auto w-full max-w-[1240px] px-5 pb-28 sm:px-8">
          <Reveal className="airmail">
            <div className="paper flex flex-col items-start gap-6 px-7 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-12 sm:py-12">
              <div>
                <h2 className="display text-[clamp(2.2rem,5vw,3.4rem)] text-ink">Your envelopes are waiting.</h2>
                <p className="mt-2 text-ink-dim">Free, no accounts. Set up a room in about a minute.</p>
              </div>
              <Link href="/new" className="btn btn-wax px-6 py-4 text-base">
                Start a draw
                <ArrowRightIcon size={18} weight="bold" />
              </Link>
            </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
