import { cookies } from "next/headers";
import { normalizeCode } from "@/lib/codes";
import type { AdminView, Budget, PlayerView, RoomView } from "@/lib/types";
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
};

export type RoomRecord = {
  code: string;
  name: string;
  createdAt: string;
  adminKeyHash: string;
  budget: Budget | null;
  note: string;
  players: PlayerRecord[];
};

const key = (code: string) => `room:${code}`;

export function parseCode(raw: string): string {
  const code = normalizeCode(decodeURIComponent(raw));
  if (!code) throw new HttpError(404, "That room code doesn't look right.");
  return code;
}

export async function loadRoom(code: string): Promise<RoomRecord | null> {
  const doc = await getStore().getDoc(key(code));
  return doc ? (JSON.parse(doc.data) as RoomRecord) : null;
}

export async function requireRoom(code: string): Promise<RoomRecord> {
  const room = await loadRoom(code);
  if (!room) throw new HttpError(404, "No room uses that code. Check it with your organizer.");
  return room;
}

export function newPlayer(name: string): PlayerRecord {
  return { id: randomId(), name, addedAt: new Date().toISOString(), claimedAt: null, pin: null, sessions: [] };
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
      players: input.players.map(newPlayer),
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
    const room = JSON.parse(doc.data) as RoomRecord;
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

export function playerView(p: PlayerRecord): PlayerView {
  return { id: p.id, name: p.name, claimed: !!p.pin };
}

export async function roomView(room: RoomRecord): Promise<RoomView> {
  const me = await currentPlayer(room);
  return {
    code: room.code,
    name: room.name,
    createdAt: room.createdAt,
    budget: room.budget,
    note: room.note,
    players: room.players.map(playerView),
    me: me ? { id: me.id, name: me.name } : null,
    isAdmin: await isAdmin(room),
  };
}

export async function adminView(room: RoomRecord): Promise<AdminView> {
  return {
    room: await roomView(room),
    players: room.players.map((p) => ({ ...playerView(p), claimedAt: p.claimedAt })),
  };
}
