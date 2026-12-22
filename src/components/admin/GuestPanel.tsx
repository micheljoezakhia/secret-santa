"use client";

import { CheckIcon, KeyIcon, PencilSimpleIcon, TrashIcon, XIcon } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { GuestListEditor } from "@/components/create/GuestListEditor";
import type { ConfirmRequest } from "@/components/ui/ConfirmModal";
import type { AdminAction } from "@/lib/schemas";
import type { AdminPlayerView } from "@/lib/types";

export function GuestPanel({
  players,
  act,
  confirm,
  extraStatus,
  addNotice,
}: {
  players: AdminPlayerView[];
  act: (a: AdminAction) => Promise<void>;
  confirm: (r: ConfirmRequest) => void;
  /** Optional extra status per guest (e.g. "opened their envelope"). */
  extraStatus?: (p: AdminPlayerView) => ReactNode;
  /** Optional text shown above the add box (e.g. what happens after the draw). */
  addNotice?: ReactNode;
}) {
  const [adding, setAdding] = useState<string[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const joined = players.filter((p) => p.claimed).length;

  const run = async (a: AdminAction) => {
    setBusy(true);
    setError(null);
    try {
      await act(a);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel p-6 sm:p-8" aria-labelledby="guests-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="guests-title" className="display text-[2.2rem] text-frost">
          Guest list
        </h2>
        <p className="text-sm text-frost-dim">
          {joined} of {players.length} have locked their name
        </p>
      </div>

      <ul className="mt-6 grid gap-2">
        {players.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-frost/[0.04] px-4 py-3 ring-1 ring-frost/10">
            {editing === p.id ? (
              <form
                className="flex flex-1 items-center gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await run({ action: "renamePlayer", playerId: p.id, name: editValue })) setEditing(null);
                }}
              >
                <input
                  className="field py-2"
                  value={editValue}
                  maxLength={40}
                  onChange={(e) => setEditValue(e.target.value)}
                  autoFocus
                  aria-label={`New name for ${p.name}`}
                />
                <button type="submit" className="btn btn-ghost btn-sm" disabled={busy} aria-label="Save name">
                  <CheckIcon size={16} weight="bold" />
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)} aria-label="Cancel rename">
                  <XIcon size={16} />
                </button>
              </form>
            ) : (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-frost">{p.name}</p>
                  <p className="mt-0.5 text-xs text-frost-dim">
                    {p.claimed ? "Joined with a PIN" : "Hasn't joined yet"}
                    {extraStatus ? extraStatus(p) : null}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <IconAction
                    label={`Rename ${p.name}`}
                    onClick={() => {
                      setEditing(p.id);
                      setEditValue(p.name);
                    }}
                  >
                    <PencilSimpleIcon size={17} />
                  </IconAction>
                  {p.claimed ? (
                    <IconAction
                      label={`Reset ${p.name}'s PIN`}
                      onClick={() =>
                        confirm({
                          title: "Reset this PIN?",
                          body: (
                            <>
                              <strong className="text-ink">{p.name}</strong> will be signed out everywhere and can pick a new PIN. Use this if they forgot it or someone else took their name.
                            </>
                          ),
                          confirmLabel: "Reset PIN",
                          onConfirm: () => act({ action: "resetPin", playerId: p.id }),
                        })
                      }
                    >
                      <KeyIcon size={17} />
                    </IconAction>
                  ) : null}
                  <IconAction
                    label={`Remove ${p.name}`}
                    onClick={() =>
                      confirm({
                        title: "Remove this guest?",
                        body: (
                          <>
                            <strong className="text-ink">{p.name}</strong> will be taken off the guest list.
                          </>
                        ),
                        confirmLabel: "Remove",
                        danger: true,
                        onConfirm: () => act({ action: "removePlayer", playerId: p.id }),
                      })
                    }
                  >
                    <TrashIcon size={17} />
                  </IconAction>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-8 border-t border-frost/10 pt-6">
        <h3 className="text-lg font-semibold text-frost">Add late guests</h3>
        {addNotice ? <div className="mt-1 text-sm text-frost-dim">{addNotice}</div> : null}
        <div className="mt-4">
          <GuestListEditor names={adding} onChange={setAdding} existing={players.map((p) => p.name)} />
        </div>
        {adding.length ? (
          <button
            type="button"
            className="btn btn-wax mt-5"
            disabled={busy}
            onClick={async () => {
              if (await run({ action: "addPlayers", names: adding })) setAdding([]);
            }}
          >
            Add {adding.length} {adding.length === 1 ? "guest" : "guests"} to the room
          </button>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="mt-5 rounded-xl bg-wax/15 px-4 py-3 text-sm text-wax-light ring-1 ring-wax/40">
          {error}
        </p>
      ) : null}
    </section>
  );
}

function IconAction({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="rounded-lg p-2 text-frost-dim transition-colors hover:bg-frost/10 hover:text-frost">
      {children}
    </button>
  );
}
