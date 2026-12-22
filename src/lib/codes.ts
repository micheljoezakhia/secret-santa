/**
 * Room codes: 8 characters from a 31-letter alphabet with no look-alikes
 * (no 0/O, 1/I/L). 31^8 is about 852 billion combinations, and lookups are
 * rate limited, so codes cannot be guessed in practice.
 *
 * This file is safe to import on the client and the server.
 */
export const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const CODE_LENGTH = 8;

/** "abcd efgh", "ABCD-EFGH" or a full room link -> "ABCD-EFGH" (or null). */
export function normalizeCode(input: string): string | null {
  if (!input) return null;
  let raw = input.trim();
  const fromLink = raw.match(/\/r\/([A-Za-z0-9-]+)/);
  if (fromLink) raw = fromLink[1];
  const chars = raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (chars.length !== CODE_LENGTH) return null;
  for (const c of chars) if (!CODE_ALPHABET.includes(c)) return null;
  return `${chars.slice(0, 4)}-${chars.slice(4)}`;
}

/** Formats partial input as the user types: "abcde" -> "ABCD-E". */
export function formatCodeInput(input: string): string {
  const chars = input.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, CODE_LENGTH);
  return chars.length > 4 ? `${chars.slice(0, 4)}-${chars.slice(4)}` : chars;
}
