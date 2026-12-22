import { draw, forbiddenSet, insertPerson, pairKey, removePerson, type Assignment, type DrawStyle } from "./draw-engine";
import { HttpError } from "./http";
import type { RoomRecord } from "./rooms";
import { hmac, randomToken, sha256 } from "./secure";
import { getStore } from "./store";

export type DrawRecord = {
  number: number;
  at: string;
  pairs: Assignment;
  /** Random salt kept secret until the reveal, so the fingerprint can't be brute-forced. */
  salt: string;
  /** sha256 of the canonical draw text: published now, checkable at the reveal. */
  commitment: string;
  style: DrawStyle;
  repeats: number;
};

export type DrawLogEntry = { number: number; at: string; commitment: string; note: string };

const HISTORY_TTL_SEC = 60 * 60 * 24 * 400;
const HISTORY_DRAWS_KEPT = 3;

const norm = (name: string) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase();

/**
 * The same group of people (by name) gets the same group key in any room,
 * so a new room with the same friends avoids last time's pairs.
 * Only keyed hashes are stored: no names, no pairs in readable form.
 */
function groupKey(names: string[]) {
  return hmac(`group|${names.map(norm).sort().join("\u0001")}`).slice(0, 32);
}

function pairFingerprint(group: string, giver: string, receiver: string) {
  return hmac(`pair|${group}|${norm(giver)}>${norm(receiver)}`).slice(0, 24);
}

export function canonicalDraw(code: string, number: number, salt: string, pairs: Assignment) {
  const lines = Object.entries(pairs)
    .map(([g, r]) => `${g}>${r}`)
    .sort();
  return `sealed-santa/v1|${code}|${number}|${salt}|${lines.join(",")}`;
}

function seal(room: RoomRecord, number: number, pairs: Assignment, style: DrawStyle, repeats: number): DrawRecord {
  const salt = randomToken(16);
  return {
    number,
    at: new Date().toISOString(),
    pairs,
    salt,
    commitment: sha256(canonicalDraw(room.code, number, salt, pairs)),
    style,
    repeats,
  };
}

export type HistoryWrite = { group: string; fingerprints: string[] };

/** Runs a full (re)draw on the room record. Call inside mutateRoom. */
export async function performDraw(room: RoomRecord, note: string): Promise<HistoryWrite> {
  if (room.players.length < 3) throw new HttpError(400, "Add at least three guests before the draw.");
  const ids = room.players.map((p) => p.id);
  const nameOf = new Map(room.players.map((p) => [p.id, p.name]));
  const group = groupKey([...nameOf.values()]);

  const avoid = new Set<string>();
  if (room.draw) for (const [g, r] of Object.entries(room.draw.pairs)) avoid.add(pairKey(g, r));

  const raw = await getStore().get(`hist:${group}`);
  if (raw) {
    const past = new Set((JSON.parse(raw) as string[][]).flat());
    for (const g of ids)
      for (const r of ids)
        if (g !== r && past.has(pairFingerprint(group, nameOf.get(g)!, nameOf.get(r)!))) avoid.add(pairKey(g, r));
  }

  let result;
  try {
    result = draw({ ids, exclusions: room.exclusions, style: room.drawStyle, avoid, previous: room.draw?.pairs ?? null });
  } catch (e) {
    throw new HttpError(400, (e as Error).message);
  }

  const number = (room.drawLog.at(-1)?.number ?? 0) + 1;
  room.draw = seal(room, number, result.pairs, room.drawStyle, result.repeats);
  room.drawLog.push({ number, at: room.draw.at, commitment: room.draw.commitment, note });
  for (const p of room.players) {
    p.viewedAt = null;
    p.matchChangedAt = null;
    p.gift = null;
    p.guess = null;
  }
  return {
    group,
    fingerprints: ids.map((g) => pairFingerprint(group, nameOf.get(g)!, nameOf.get(result.pairs[g])!)),
  };
}

/** Remember this draw's pairs (as keyed hashes) for future rooms with the same people. */
export async function saveHistory(write: HistoryWrite) {
  const store = getStore();
  const key = `hist:${write.group}`;
  const raw = await store.get(key);
  const draws = raw ? (JSON.parse(raw) as string[][]) : [];
  draws.push(write.fingerprints);
  await store.set(key, JSON.stringify(draws.slice(-HISTORY_DRAWS_KEPT)), HISTORY_TTL_SEC);
}

/** Adds a guest after the draw by changing a single envelope. */
export function slipIn(room: RoomRecord, newcomerId: string, newcomerName: string) {
  if (!room.draw) return;
  const res = insertPerson(room.draw.pairs, newcomerId, forbiddenSet(room.exclusions));
  if (!res) throw new HttpError(409, `${newcomerName} can't be slipped in with the current keep-apart rules. Redraw everyone instead.`);
  const changed = room.players.find((p) => p.id === res.changedGiver);
  if (changed) {
    changed.viewedAt = null;
    changed.matchChangedAt = new Date().toISOString();
    changed.gift = null;
  }
  // whoever now receives from the newcomer has a new Santa, so their guess no longer applies
  const newSantaFor = room.players.find((p) => p.id === res.pairs[newcomerId]);
  if (newSantaFor) newSantaFor.guess = null;
  const d = room.draw;
  room.draw = seal(room, d.number, res.pairs, d.style, d.repeats);
  room.drawLog.push({ number: d.number, at: room.draw.at, commitment: room.draw.commitment, note: `${newcomerName} joined after the draw` });
}

/** Removes a guest after the draw by handing their match to their Santa. */
export function spliceOut(room: RoomRecord, leavingId: string, leavingName: string) {
  if (!room.draw) return;
  const res = removePerson(room.draw.pairs, leavingId, forbiddenSet(room.exclusions));
  if (!res) {
    throw new HttpError(409, `Removing ${leavingName} needs a fresh draw for everyone.`);
  }
  const changed = room.players.find((p) => p.id === res.changedGiver);
  if (changed) {
    changed.viewedAt = null;
    changed.matchChangedAt = new Date().toISOString();
    changed.gift = null;
  }
  // the leaving guest's giftee now has a new Santa; guesses naming the leaver are void
  for (const p of room.players) {
    if (p.id === res.pairs[res.changedGiver] || p.guess === leavingId) p.guess = null;
  }
  const d = room.draw;
  room.draw = seal(room, d.number, res.pairs, d.style, d.repeats);
  room.drawLog.push({ number: d.number, at: room.draw.at, commitment: room.draw.commitment, note: `${leavingName} left after the draw` });
}

/** True when a scheduled automatic draw is due. */
/** Secret Santa ends by itself at the end date. */
export function revealDue(room: RoomRecord, now = Date.now()) {
  return !room.revealedAt && !!room.draw && !!room.dates.endsAt && Date.parse(room.dates.endsAt) <= now;
}

export function autoDrawDue(room: RoomRecord, now = Date.now()) {
  return !room.draw && !!room.dates.drawAt && Date.parse(room.dates.drawAt) <= now && room.players.length >= 3;
}
