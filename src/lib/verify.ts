/**
 * Recomputes a draw fingerprint in the browser, exactly the way the server
 * sealed it (see canonicalDraw in lib/server/draws.ts).
 */
export function canonicalDraw(code: string, number: number, salt: string, pairs: [string, string][]) {
  const lines = pairs.map(([g, r]) => `${g}>${r}`).sort();
  return `sealed-santa/v1|${code}|${number}|${salt}|${lines.join(",")}`;
}

export async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Splits an assignment into its loops: A gives to B gives to C ... back to A. */
export function chains(pairs: [string, string][]): string[][] {
  const next = new Map(pairs);
  const seen = new Set<string>();
  const out: string[][] = [];
  for (const [start] of [...pairs].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (seen.has(start)) continue;
    const loop: string[] = [];
    let cur: string | undefined = start;
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      loop.push(cur);
      cur = next.get(cur);
    }
    out.push(loop);
  }
  return out.sort((a, b) => b.length - a.length);
}
