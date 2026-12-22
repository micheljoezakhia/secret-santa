import { createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { CODE_ALPHABET, CODE_LENGTH } from "@/lib/codes";

/**
 * Every random value in Sealed Santa comes from Node's `crypto` module,
 * which draws from the operating system's cryptographically secure
 * random number generator (the same source used for TLS keys).
 * `randomInt` uses rejection sampling, so there is no modulo bias.
 */

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export function randomToken(bytes = 24): string {
  return randomBytes(bytes).toString("base64url");
}

export function randomId(): string {
  return randomBytes(9).toString("base64url");
}

export function newRoomCode(): string {
  let out = "";
  for (let i = 0; i < CODE_LENGTH; i++) out += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `${out.slice(0, 4)}-${out.slice(4)}`;
}

export function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

function secret(): string {
  const s = process.env.SANTA_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("SANTA_SECRET is missing. Add it in the Vercel project settings.");
  }
  return "local-development-secret-not-for-production";
}

export function hmac(input: string): string {
  return createHmac("sha256", secret()).update(input).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export async function hashPin(pin: string): Promise<{ salt: string; hash: string }> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(pin, salt, 32);
  return { salt: salt.toString("base64url"), hash: hash.toString("base64url") };
}

export async function verifyPin(pin: string, stored: { salt: string; hash: string }): Promise<boolean> {
  const hash = await scryptAsync(pin, Buffer.from(stored.salt, "base64url"), 32);
  return safeEqual(hash.toString("base64url"), stored.hash);
}
