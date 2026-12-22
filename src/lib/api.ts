"use client";

export class ApiFailure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** JSON fetch helper for the app's own API. Throws ApiFailure with the server's message. */
export async function api<T>(path: string, body?: unknown, method?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: method ?? (body === undefined ? "GET" : "POST"),
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiFailure(0, "You seem to be offline. Check your connection and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiFailure(res.status, data.error ?? "Something went wrong. Try again.");
  return data as T;
}

const adminKeyStorage = (code: string) => `sealed-santa:admin:${code}`;

export function rememberAdminKey(code: string, key: string) {
  try {
    localStorage.setItem(adminKeyStorage(code), key);
  } catch {
    /* private mode */
  }
}

export function forgetAdminKey(code: string) {
  try {
    localStorage.removeItem(adminKeyStorage(code));
  } catch {
    /* private mode */
  }
}

export function recallAdminKey(code: string): string | null {
  try {
    return localStorage.getItem(adminKeyStorage(code));
  } catch {
    return null;
  }
}

export function roomUrl(code: string) {
  return `${window.location.origin}/r/${code}`;
}

export function organizerUrl(code: string, key: string) {
  return `${window.location.origin}/r/${code}/admin#key=${key}`;
}
