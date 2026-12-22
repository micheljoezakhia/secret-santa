import { cookies } from "next/headers";
import { normalizeCode } from "@/lib/codes";
import type { AdminView, Budget, GiftProgress, GiftStatus, MeView, PlayerView, RoomDates, RoomView, Wish } from "@/lib/types";
import type { DrawStyle } from "./draw-engine";
import type { DrawLogEntry, DrawRecord } from "./draws";
import { HttpError } from "./http";
import { newRoomCode, randomId, randomToken, safeEqual, sha256 } from "./secure";
import { getStore } from "./store";

export const ROOM_TTL_SEC = 60 * 60 * 24 * 200; // rooms live for ~200 days after their last change
export const MAX_PLAYERS = 60;
const MAX_SESSIONS = 5;

export type PlayerRecord = {
  id: string;
  name: string;
  addedAt: string;
  claimedAt: string | null;
  pin: { salt: string; hash: string } | null;
  /** sha256 hashes of session tokens (one per signed-in device) */
  sessions: string[];
  /** When they broke the seal on their current envelope. */
  viewedAt: string | null;
  /** Set when a late change gave them a new match. */
  matchChangedAt: string | null;
  /** Their wishlist; only the person who draws them can read it. */
  wishes: Wish[];
  /** Progress on the gift they are giving (reset when their match changes). */
  gift: GiftStatus | null;
  /** Who they think their Santa is (player id), hidden until the reveal. */
  guess: string | null;
};

export type RoomRecord = {
  code: string;
  name: string;
  createdAt: string;
  adminKeyHash: string;
  budget: Budget | null;
  note: string;
  dates: RoomDates;
  players: PlayerRecord[];
  /** Pairs of player ids who must not draw each other. */
  exclusions: [string, string][];
  drawStyle: DrawStyle;
  draw: DrawRecord | null;
  drawLog: DrawLogEntry[];
  /** Set once Secret Santa has ended and the draw is public. Final. */
  revealedAt: string | null;
};

/** Fills fields added after a room was created, so older rooms keep working. */
function normalize(room: RoomRecord): RoomRecord {
  room.exclusions ??= [];
  room.dates ??= { drawAt: null, exchangeAt: null, endsAt: null };
  room.drawStyle ??= "classic";
  room.draw ??= null;
  room.drawLog ??= [];
  room.revealedAt ??= null;
  for (const p of room.players) {
    p.viewedAt ??= null;
    p.matchChangedAt ??= null;
    p.wishes ??= [];
    p.gift ??= null;
    p.guess ??= null;
  }
  return room;
}

const key = (code: string) => `room:${code}`;

export function parseCode(raw: string): string {
  const code = normalizeCode(decodeURIComponent(raw));
  if (!code) throw new HttpError(404, "That room code doesn't look right.");
  return code;
}

export async function loadRoom(code: string): Promise<RoomRecord | null> {
  const doc = await getStore().getDoc(key(code));
  return doc ? normalize(JSON.parse(doc.data) as RoomRecord) : null;
}

export async function requireRoom(code: string): Promise<RoomRecord> {
  const room = await loadRoom(code);
  if (!room) throw new HttpError(404, "No room uses that code. Check it with your organizer.");
  return room;
}

export function newPlayer(name: string): PlayerRecord {
  return {
    id: randomId(),
    name,
    addedAt: new Date().toISOString(),
    claimedAt: null,
    pin: null,
    sessions: [],
    viewedAt: null,
    matchChangedAt: null,
    wishes: [],
    gift: null,
    guess: null,
  };
}

export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, 40);
}

export function assertUniqueNames(names: string[]) {
  const seen = new Set<string>();
  for (const n of names) {
    const k = n.toLocaleLowerCase();
    if (seen.has(k)) throw new HttpError(400, `"${n}" is on the list twice. Add a last initial to tell them apart.`);
    seen.add(k);
  }
}

export async function createRoom(input: {
  name: string;
  budget: Budget | null;
  note: string;
  dates: RoomDates;
  players: string[];
  extra?: (room: RoomRecord) => void;
}): Promise<{ room: RoomRecord; adminKey: string }> {
  const store = getStore();
  const adminKey = randomToken(24);
  for (let attempt = 0; attempt < 6; attempt++) {
    const code = newRoomCode();
    const room: RoomRecord = {
      code,
      name: input.name,
      createdAt: new Date().toISOString(),
      adminKeyHash: sha256(adminKey),
      budget: input.budget,
      note: input.note,
      dates: input.dates,
      players: input.players.map(newPlayer),
      exclusions: [],
      drawStyle: "classic",
      draw: null,
      drawLog: [],
      revealedAt: null,
    };
    input.extra?.(room);
    if (await store.casDoc(key(code), 0, JSON.stringify(room), ROOM_TTL_SEC)) {
      return { room, adminKey };
    }
  }
  throw new HttpError(503, "Couldn't reserve a room code. Try again.");
}

/**
 * Read-modify-write with optimistic locking. `mutate` may throw HttpError
 * to reject the change; it is re-run on conflicts with fresh data.
 */
export async function mutateRoom<T>(
  code: string,
  mutate: (room: RoomRecord) => T | Promise<T>,
): Promise<{ room: RoomRecord; result: T }> {
  const store = getStore();
  for (let attempt = 0; attempt < 8; attempt++) {
    const doc = await store.getDoc(key(code));
    if (!doc) throw new HttpError(404, "No room uses that code. Check it with your organizer.");
    const room = normalize(JSON.parse(doc.data) as RoomRecord);
    const result = await mutate(room);
    if (await store.casDoc(key(code), doc.v, JSON.stringify(room), ROOM_TTL_SEC)) {
      return { room, result };
    }
  }
  throw new HttpError(409, "Lots happening in this room right now. Try again.");
}

/* ---------------- sessions & cookies ---------------- */

const playerCookie = (code: string) => `ssp_${code}`;
const adminCookie = (code: string) => `ssa_${code}`;

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: ROOM_TTL_SEC,
};

/** Adds a new device session to the player and returns the cookie value. */
export function startSession(player: PlayerRecord): string {
  const token = randomToken(24);
  player.sessions = [sha256(token), ...player.sessions].slice(0, MAX_SESSIONS);
  return `${player.id}.${token}`;
}

export async function setPlayerCookie(code: string, value: string) {
  (await cookies()).set(playerCookie(code), value, cookieBase);
}

export async function clearPlayerCookie(code: string) {
  (await cookies()).delete(playerCookie(code));
}

export async function setAdminCookie(code: string, adminKey: string) {
  (await cookies()).set(adminCookie(code), adminKey, cookieBase);
}

async function readPlayerCookie(code: string): Promise<{ playerId: string; tokenHash: string } | null> {
  const raw = (await cookies()).get(playerCookie(code))?.value;
  if (!raw) return null;
  const dot = raw.indexOf(".");
  if (dot < 1) return null;
  return { playerId: raw.slice(0, dot), tokenHash: sha256(raw.slice(dot + 1)) };
}

export async function currentPlayer(room: RoomRecord): Promise<PlayerRecord | null> {
  const c = await readPlayerCookie(room.code);
  if (!c) return null;
  const player = room.players.find((p) => p.id === c.playerId);
  if (!player) return null;
  return player.sessions.some((s) => safeEqual(s, c.tokenHash)) ? player : null;
}

export async function requirePlayer(room: RoomRecord): Promise<PlayerRecord> {
  const p = await currentPlayer(room);
  if (!p) throw new HttpError(401, "Pick your name and enter your PIN first.");
  return p;
}

/** The session token hash for the current device, if any. */
export async function currentSessionHash(code: string): Promise<string | null> {
  return (await readPlayerCookie(code))?.tokenHash ?? null;
}

export async function isAdmin(room: RoomRecord): Promise<boolean> {
  const raw = (await cookies()).get(adminCookie(room.code))?.value;
  return !!raw && safeEqual(sha256(raw), room.adminKeyHash);
}

export async function requireAdmin(room: RoomRecord) {
  if (!(await isAdmin(room))) throw new HttpError(403, "Only the organizer can do that.");
}

/* ---------------- views ---------------- */

export function playerView(p: PlayerRecord, room: RoomRecord): PlayerView {
  return { id: p.id, name: p.name, claimed: !!p.pin, opened: !!room.draw && !!p.viewedAt };
}

function meView(room: RoomRecord, me: PlayerRecord): MeView {
  const matchId = room.draw?.pairs[me.id];
  const match = matchId ? room.players.find((p) => p.id === matchId) : undefined;
  const opened = !!room.draw && !!me.viewedAt;
  const santaId = santaIdOf(room, me.id);
  const santa = santaId ? room.players.find((p) => p.id === santaId) : undefined;
  return {
    id: me.id,
    name: me.name,
    envelope: !room.draw || !match ? "waiting" : opened ? "opened" : "sealed",
    match: opened && match ? { id: match.id, name: match.name, wishes: match.wishes } : null,
    matchChanged: !!me.matchChangedAt && !opened,
    wishes: me.wishes,
    gift: match ? me.gift : null,
    santaGift: santa?.gift ?? null,
    guess: me.guess,
  };
}

/** The giver who drew this player in the current draw. */
export function santaIdOf(room: RoomRecord, playerId: string): string | null {
  if (!room.draw) return null;
  return Object.keys(room.draw.pairs).find((giver) => room.draw!.pairs[giver] === playerId) ?? null;
}

export function matchFor(room: RoomRecord, me: PlayerRecord) {
  const matchId = room.draw?.pairs[me.id];
  return matchId ? (room.players.find((p) => p.id === matchId) ?? null) : null;
}

export async function roomView(room: RoomRecord): Promise<RoomView> {
  const me = await currentPlayer(room);
  return {
    code: room.code,
    name: room.name,
    createdAt: room.createdAt,
    budget: room.budget,
    note: room.note,
    dates: room.dates,
    players: room.players.map((p) => playerView(p, room)),
    me: me ? meView(room, me) : null,
    isAdmin: await isAdmin(room),
    draw: room.draw ? { number: room.draw.number, at: room.draw.at, commitment: room.draw.commitment, style: room.draw.style } : null,
    drawLog: room.drawLog,
    giftProgress: room.draw ? giftProgress(room) : null,
    reveal:
      room.revealedAt && room.draw
        ? {
            at: room.revealedAt,
            salt: room.draw.salt,
            pairs: Object.entries(room.draw.pairs),
            guesses: room.players
              .filter((p) => p.guess)
              .map((p) => ({ playerId: p.id, guessId: p.guess!, correct: santaIdOf(room, p.id) === p.guess })),
          }
        : null,
  };
}

export function assertNotRevealed(room: RoomRecord) {
  if (room.revealedAt) throw new HttpError(409, "This Secret Santa has ended and the draw is public. Start a new room for another round.");
}

const GIFT_ORDER: GiftStatus[] = ["bought", "wrapped", "given"];

function giftProgress(room: RoomRecord): GiftProgress {
  const reached = (step: GiftStatus) =>
    room.players.filter((p) => p.gift && room.draw!.pairs[p.id] && GIFT_ORDER.indexOf(p.gift) >= GIFT_ORDER.indexOf(step)).length;
  return { bought: reached("bought"), wrapped: reached("wrapped"), given: reached("given") };
}

export async function adminView(room: RoomRecord): Promise<AdminView> {
  return {
    room: await roomView(room),
    players: room.players.map((p) => ({ ...playerView(p, room), claimedAt: p.claimedAt })),
    exclusions: room.exclusions,
    drawStyle: room.drawStyle,
  };
}
