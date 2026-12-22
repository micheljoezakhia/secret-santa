import type { z } from "zod";
import { getStore, StoreNotConfiguredError } from "./store";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Runs a route handler body and turns thrown errors into JSON responses. */
export async function route(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof StoreNotConfiguredError) {
      return Response.json({ error: err.message }, { status: 503 });
    }
    console.error(err);
    return Response.json({ error: "Something went wrong on our side. Try again in a moment." }, { status: 500 });
  }
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}

/** Fixed-window rate limit. Throws a 429 once `max` hits happen inside `windowSec`. */
export async function limit(key: string, max: number, windowSec: number, message?: string) {
  const count = await getStore().incr(`rl:${key}`, windowSec);
  if (count > max) {
    throw new HttpError(429, message ?? "Too many tries. Wait a few minutes and try again.");
  }
}

/** Peeks at a counter without incrementing it. */
export async function overLimit(key: string, max: number): Promise<boolean> {
  const v = await getStore().get(`rl:${key}`);
  return v != null && Number(v) >= max;
}

export async function readJson<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, "The request body wasn't valid JSON.");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new HttpError(400, issue?.message ?? "Some fields are missing or invalid.");
  }
  return parsed.data;
}
