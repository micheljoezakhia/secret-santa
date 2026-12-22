import { afterEach, describe, expect, it, vi } from "vitest";
import { RedisStore, createRedisClient, readDocFields } from "./store";

describe("readDocFields", () => {
  it("reads the raw [d, v] list the client returns", () => {
    expect(readDocFields(['{"name":"Rooftop crew"}', "3"])).toEqual({ data: '{"name":"Rooftop crew"}', v: 3 });
  });

  it("reads a { d, v } record too", () => {
    expect(readDocFields({ d: "{}", v: 1 })).toEqual({ data: "{}", v: 1 });
  });

  it("treats a missing room as null", () => {
    expect(readDocFields(null)).toBeNull();
    expect(readDocFields([null, null])).toBeNull();
    expect(readDocFields(["{}", null])).toBeNull();
    expect(readDocFields({ d: null, v: null })).toBeNull();
    expect(readDocFields(["{}", "not-a-number"])).toBeNull();
  });
});

describe("RedisStore.getDoc with the production client settings", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** Answers every command with `result`, in single-command or pipeline format. */
  function fakeUpstash(result: unknown) {
    const calls: unknown[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: { body: string }) => {
        const body = JSON.parse(init.body) as unknown[];
        const pipelined = /\/(pipeline|multi-exec)$/.test(String(url));
        const commands = pipelined ? body : [body];
        calls.push(...commands);
        const payload = pipelined ? commands.map(() => ({ result })) : { result };
        return new Response(JSON.stringify(payload), { status: 200, headers: { "content-type": "application/json" } });
      }),
    );
    return calls;
  }

  it("finds a stored room", async () => {
    const calls = fakeUpstash(['{"code":"TWGV-V3D6"}', "2"]);
    const store = new RedisStore(createRedisClient("https://example.upstash.io", "test-token"));
    await expect(store.getDoc("room:TWGV-V3D6")).resolves.toEqual({ data: '{"code":"TWGV-V3D6"}', v: 2 });
    expect(calls).toEqual([["hmget", "room:TWGV-V3D6", "d", "v"]]);
  });

  it("returns null when the room does not exist", async () => {
    fakeUpstash([null, null]);
    const store = new RedisStore(createRedisClient("https://example.upstash.io", "test-token"));
    await expect(store.getDoc("room:NONE-NONE")).resolves.toBeNull();
  });
});
