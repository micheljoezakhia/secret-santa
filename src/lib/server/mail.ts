import type { MailMessage, MailView } from "@/lib/types";
import { HttpError } from "./http";
import { matchFor, ROOM_TTL_SEC, type PlayerRecord, type RoomRecord } from "./rooms";
import { randomId } from "./secure";
import { getStore } from "./store";

const MAX_MESSAGES = 200;

type Stored = { id: string; from: "santa" | "giftee"; text: string; at: string };

/**
 * One thread per Santa/giftee pair within a draw. A redraw starts new threads;
 * a late change only moves the one Santa whose giftee changed.
 */
const threadKey = (room: RoomRecord, giverId: string, receiverId: string) => `mail:${room.code}:${room.draw!.number}:${giverId}:${receiverId}`;

export function santaOf(room: RoomRecord, me: PlayerRecord): PlayerRecord | null {
  if (!room.draw) return null;
  const giver = Object.keys(room.draw.pairs).find((g) => room.draw!.pairs[g] === me.id);
  return giver ? (room.players.find((p) => p.id === giver) ?? null) : null;
}

async function read(key: string, viewer: "santa" | "giftee"): Promise<MailMessage[]> {
  const raw = await getStore().listRange(key, 0, -1);
  return raw.map((r) => {
    const m = JSON.parse(r) as Stored;
    return { id: m.id, mine: m.from === viewer, text: m.text, at: m.at };
  });
}

/** The two conversations a guest can see. Names only appear for the giftee they drew. */
export async function mailView(room: RoomRecord, me: PlayerRecord): Promise<MailView> {
  const match = room.draw && me.viewedAt ? matchFor(room, me) : null;
  const santa = santaOf(room, me);
  return {
    toGiftee: match ? { name: match.name, messages: await read(threadKey(room, me.id, match.id), "santa") } : null,
    fromSanta: santa ? { messages: await read(threadKey(room, santa.id, me.id), "giftee"), name: room.revealedAt ? santa.name : null } : null,
  };
}

export async function postMail(room: RoomRecord, me: PlayerRecord, thread: "giftee" | "santa", text: string) {
  let key: string;
  let from: Stored["from"];
  if (thread === "giftee") {
    const match = room.draw && me.viewedAt ? matchFor(room, me) : null;
    if (!match) throw new HttpError(409, "Open your envelope before writing to your giftee.");
    key = threadKey(room, me.id, match.id);
    from = "santa";
  } else {
    const santa = santaOf(room, me);
    if (!santa) throw new HttpError(409, "Nobody has drawn you yet. Wait for the draw.");
    key = threadKey(room, santa.id, me.id);
    from = "giftee";
  }
  const msg: Stored = { id: randomId(), from, text, at: new Date().toISOString() };
  await getStore().listPush(key, JSON.stringify(msg), MAX_MESSAGES, ROOM_TTL_SEC);
}
