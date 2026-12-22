import { Redis } from "@upstash/redis";

/**
 * A tiny key-value layer with two backends:
 * - Upstash Redis in production (env vars added by the Vercel integration)
 * - an in-memory map for local development
 *
 * Rooms are stored as versioned documents and written with compare-and-set,
 * so two people claiming names at the same moment can't overwrite each other.
 */
export interface Store {
  getDoc(key: string): Promise<{ data: string; v: number } | null>;
  /** Writes only if the stored version still equals expectedV (0 = must not exist). */
  casDoc(key: string, expectedV: number, data: string, ttlSec: number): Promise<boolean>;
  incr(key: string, ttlSec: number): Promise<number>;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSec: number): Promise<void>;
  del(key: string): Promise<void>;
  listPush(key: string, value: string, max: number, ttlSec: number): Promise<void>;
  listRange(key: string, start: number, stop: number): Promise<string[]>;
}

const CAS_SCRIPT = `
local v = redis.call('HGET', KEYS[1], 'v')
if (not v and ARGV[1] == '0') or v == ARGV[1] then
  redis.call('HSET', KEYS[1], 'd', ARGV[2], 'v', ARGV[3])
  redis.call('EXPIRE', KEYS[1], tonumber(ARGV[4]))
  return 1
end
return 0
`;

const INCR_SCRIPT = `
local c = redis.call('INCR', KEYS[1])
if c == 1 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1])) end
return c
`;

const PUSH_SCRIPT = `
redis.call('RPUSH', KEYS[1], ARGV[1])
redis.call('LTRIM', KEYS[1], -tonumber(ARGV[2]), -1)
redis.call('EXPIRE', KEYS[1], tonumber(ARGV[3]))
return 1
`;

/**
 * HMGET comes back as a plain [d, v] list because the client runs with
 * automaticDeserialization off (room JSON must stay a string). With it on,
 * the client returns a { d, v } record, so both shapes are read.
 */
export function readDocFields(raw: unknown): { data: string; v: number } | null {
  let d: unknown = null;
  let v: unknown = null;
  if (Array.isArray(raw)) {
    [d, v] = raw;
  } else if (raw && typeof raw === "object") {
    ({ d = null, v = null } = raw as { d?: unknown; v?: unknown });
  }
  if (d == null || v == null) return null;
  const version = Number(v);
  if (!Number.isFinite(version)) return null;
  return { data: String(d), v: version };
}

export class RedisStore implements Store {
  constructor(private redis: Redis) {}

  async getDoc(key: string) {
    return readDocFields(await this.redis.hmget(key, "d", "v"));
  }

  async casDoc(key: string, expectedV: number, data: string, ttlSec: number) {
    const ok = await this.redis.eval(CAS_SCRIPT, [key], [String(expectedV), data, String(expectedV + 1), String(ttlSec)]);
    return Number(ok) === 1;
  }

  async incr(key: string, ttlSec: number) {
    return Number(await this.redis.eval(INCR_SCRIPT, [key], [String(ttlSec)]));
  }

  async get(key: string) {
    const v = await this.redis.get<string>(key);
    return v == null ? null : String(v);
  }

  async set(key: string, value: string, ttlSec: number) {
    await this.redis.set(key, value, { ex: ttlSec });
  }

  async del(key: string) {
    await this.redis.del(key);
  }

  async listPush(key: string, value: string, max: number, ttlSec: number) {
    await this.redis.eval(PUSH_SCRIPT, [key], [value, String(max), String(ttlSec)]);
  }

  async listRange(key: string, start: number, stop: number) {
    const items = await this.redis.lrange<string>(key, start, stop);
    return items.map(String);
  }
}

type Entry = { value: unknown; v?: number; expiresAt: number };

class MemoryStore implements Store {
  private map = new Map<string, Entry>();

  private read(key: string) {
    const e = this.map.get(key);
    if (!e) return null;
    if (e.expiresAt < Date.now()) {
      this.map.delete(key);
      return null;
    }
    return e;
  }

  async getDoc(key: string) {
    const e = this.read(key);
    return e ? { data: e.value as string, v: e.v ?? 1 } : null;
  }

  async casDoc(key: string, expectedV: number, data: string, ttlSec: number) {
    const e = this.read(key);
    const current = e ? (e.v ?? 1) : 0;
    if (current !== expectedV) return false;
    this.map.set(key, { value: data, v: expectedV + 1, expiresAt: Date.now() + ttlSec * 1000 });
    return true;
  }

  async incr(key: string, ttlSec: number) {
    const e = this.read(key);
    const next = (e ? Number(e.value) : 0) + 1;
    this.map.set(key, { value: next, expiresAt: e ? e.expiresAt : Date.now() + ttlSec * 1000 });
    return next;
  }

  async get(key: string) {
    const e = this.read(key);
    return e ? String(e.value) : null;
  }

  async set(key: string, value: string, ttlSec: number) {
    this.map.set(key, { value, expiresAt: Date.now() + ttlSec * 1000 });
  }

  async del(key: string) {
    this.map.delete(key);
  }

  async listPush(key: string, value: string, max: number, ttlSec: number) {
    const e = this.read(key);
    const list = e ? [...(e.value as string[]), value] : [value];
    this.map.set(key, { value: list.slice(-max), expiresAt: Date.now() + ttlSec * 1000 });
  }

  async listRange(key: string, start: number, stop: number) {
    const e = this.read(key);
    if (!e) return [];
    const list = e.value as string[];
    const end = stop < 0 ? list.length + stop + 1 : stop + 1;
    const from = start < 0 ? Math.max(0, list.length + start) : start;
    return list.slice(from, end);
  }
}

export function createRedisClient(url: string, token: string): Redis {
  return new Redis({ url, token, automaticDeserialization: false });
}

function redisFromEnv(): Redis | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return createRedisClient(url, token);
}

export class StoreNotConfiguredError extends Error {
  constructor() {
    super("The database isn't connected yet. Add Upstash Redis to this Vercel project.");
  }
}

const globalForStore = globalThis as unknown as { __santaStore?: Store };

export function getStore(): Store {
  if (globalForStore.__santaStore) return globalForStore.__santaStore;
  const redis = redisFromEnv();
  if (redis) {
    globalForStore.__santaStore = new RedisStore(redis);
  } else if (process.env.VERCEL) {
    // On Vercel, an in-memory store would silently lose rooms between requests.
    throw new StoreNotConfiguredError();
  } else {
    globalForStore.__santaStore = new MemoryStore();
  }
  return globalForStore.__santaStore;
}
