"use client";

import { ArrowCounterClockwiseIcon, TreeEvergreenIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { SealedEnvelope } from "@/components/postal/SealedEnvelope";
import { Stamp } from "@/components/postal/Stamp";
import { Postmark } from "@/components/postal/Postmark";

/** The hero's live demo: the same envelope players open in a real room. */
export function DemoEnvelope() {
  const [round, setRound] = useState(0);
  const [opened, setOpened] = useState(false);

  return (
    <div className="relative">
      <Postmark
        className="pointer-events-none absolute -left-6 -top-10 hidden w-48 -rotate-12 text-frost/15 sm:block"
        center={["24 DEC", "2026"]}
      />
      <SealedEnvelope
        key={round}
        addressee="For you"
        subline="Demo envelope"
        corner={
          <Stamp
            className="w-[64px] rotate-[5deg]"
            icon={<TreeEvergreenIcon size={18} weight="fill" />}
            value="25"
          />
        }
        onOpen={() => {
          setOpened(true);
          return true;
        }}
        letter={
          <div className="flex h-full flex-col items-center justify-start px-4 pt-[7%] text-center">
            <p className="label text-[10px] text-ink-dim">North Pole sorting office</p>
            <p className="mt-2 text-sm text-ink-dim">You are the Secret Santa for</p>
            <p className="script mt-1 text-[clamp(30px,8vw,46px)] leading-[1.35] text-wax">Yara</p>
            <p className="mt-1 text-xs text-ink-dim">Budget €30, swap on 24 December</p>
          </div>
        }
      />
      {opened ? (
        <div className="-mt-2 flex justify-center">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setOpened(false);
              setRound((r) => r + 1);
            }}
          >
            <ArrowCounterClockwiseIcon size={16} />
            Seal it again
          </button>
        </div>
      ) : null}
    </div>
  );
}
