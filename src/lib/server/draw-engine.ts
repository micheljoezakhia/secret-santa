import { randomInt } from "node:crypto";

/**
 * The Secret Santa draw.
 *
 * Randomness: every choice comes from `crypto.randomInt`, Node's interface to the
 * operating system's cryptographically secure random generator. It cannot be
 * seeded or predicted, so the same people in the same order never produce a
 * predictable result.
 *
 * Fairness: we shuffle with Fisher-Yates and reject any result that breaks a
 * rule (someone drawing themselves, or a "keep apart" pair). Rejection sampling
 * keeps the result uniform: every valid assignment is equally likely.
 *
 * No repeats: on a redraw (or a new room with the same people) we keep sampling
 * until we find an assignment that shares no pairs with earlier draws. If the
 * rules make that impossible, we pick the valid assignment with the fewest
 * repeats and never the exact same result again when an alternative exists.
 */

export type Rand = (maxExclusive: number) => number;
export const cryptoRand: Rand = (n) => randomInt(n);

export type DrawStyle = "classic" | "circle";
export type Assignment = Record<string, string>; // giverId -> receiverId

export function shuffle<T>(items: readonly T[], rand: Rand = cryptoRand): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pairKey(giver: string, receiver: string) {
  return `${giver}>${receiver}`;
}

/** "Keep apart" pairs block both directions. */
export function forbiddenSet(exclusions: readonly (readonly [string, string])[]): Set<string> {
  const s = new Set<string>();
  for (const [a, b] of exclusions) {
    s.add(pairKey(a, b));
    s.add(pairKey(b, a));
  }
  return s;
}

const allowed = (g: string, r: string, forbidden: Set<string>) => g !== r && !forbidden.has(pairKey(g, r));

/** One uniformly random candidate. Returns null if it breaks a rule. */
export function sampleOnce(ids: readonly string[], forbidden: Set<string>, style: DrawStyle, rand: Rand): Assignment | null {
  const out: Assignment = {};
  if (style === "circle") {
    const order = shuffle(ids, rand);
    for (let i = 0; i < order.length; i++) {
      const g = order[i];
      const r = order[(i + 1) % order.length];
      if (!allowed(g, r, forbidden)) return null;
      out[g] = r;
    }
    return out;
  }
  const receivers = shuffle(ids, rand);
  for (let i = 0; i < ids.length; i++) {
    if (!allowed(ids[i], receivers[i], forbidden)) return null;
    out[ids[i]] = receivers[i];
  }
  return out;
}

/**
 * Randomized backtracking. Used when rules are so tight that random sampling
 * rarely hits a valid result, and to prove a set of rules is impossible.
 */
export function searchAssignment(
  ids: readonly string[],
  forbidden: Set<string>,
  style: DrawStyle,
  rand: Rand,
  budget = 200_000,
): Assignment | null {
  let steps = 0;
  if (style === "circle") {
    const order = shuffle(ids, rand);
    const start = order[0];
    const path = [start];
    const used = new Set(path);
    const dfs = (): boolean => {
      if (++steps > budget) return false;
      if (path.length === ids.length) return allowed(path[path.length - 1], start, forbidden);
      const last = path[path.length - 1];
      for (const next of shuffle(ids, rand)) {
        if (used.has(next) || !allowed(last, next, forbidden)) continue;
        path.push(next);
        used.add(next);
        if (dfs()) return true;
        path.pop();
        used.delete(next);
      }
      return false;
    };
    if (!dfs()) return null;
    const out: Assignment = {};
    path.forEach((g, i) => (out[g] = path[(i + 1) % path.length]));
    return out;
  }

  const givers = shuffle(ids, rand);
  const taken = new Set<string>();
  const out: Assignment = {};
  const dfs = (i: number): boolean => {
    if (++steps > budget) return false;
    if (i === givers.length) return true;
    const g = givers[i];
    for (const r of shuffle(ids, rand)) {
      if (taken.has(r) || !allowed(g, r, forbidden)) continue;
      taken.add(r);
      out[g] = r;
      if (dfs(i + 1)) return true;
      taken.delete(r);
      delete out[g];
    }
    return false;
  };
  return dfs(0) ? out : null;
}

export type DrawInput = {
  ids: readonly string[];
  exclusions: readonly (readonly [string, string])[];
  style: DrawStyle;
  /** Pairs to avoid if at all possible (from earlier draws). */
  avoid?: ReadonlySet<string>;
  /** The previous result in this room: never returned again if any alternative exists. */
  previous?: Assignment | null;
  rand?: Rand;
  maxSamples?: number;
  timeBudgetMs?: number;
};

export type DrawResult = {
  pairs: Assignment;
  /** Pairs that repeat an earlier draw (0 unless the rules left no choice). */
  repeats: number;
  samples: number;
};

export class ImpossibleDrawError extends Error {}

function sameAssignment(a: Assignment, b: Assignment | null | undefined) {
  if (!b) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k]);
}

export function draw(input: DrawInput): DrawResult {
  const { ids, style, avoid = new Set<string>(), previous = null, rand = cryptoRand, maxSamples = 40_000, timeBudgetMs = 400 } = input;
  if (ids.length < 3) throw new ImpossibleDrawError("A draw needs at least three people.");
  if (new Set(ids).size !== ids.length) throw new ImpossibleDrawError("Every person must be unique.");

  const forbidden = forbiddenSet(input.exclusions);
  const score = (a: Assignment) => {
    let repeats = 0;
    for (const g of Object.keys(a)) if (avoid.has(pairKey(g, a[g]))) repeats++;
    return repeats + (sameAssignment(a, previous) ? 1_000_000 : 0);
  };

  let best: Assignment | null = null;
  let bestScore = Infinity;
  let samples = 0;
  const started = Date.now();

  while (samples < maxSamples) {
    samples++;
    const candidate = sampleOnce(ids, forbidden, style, rand);
    if (candidate) {
      const s = score(candidate);
      if (s < bestScore) {
        best = candidate;
        bestScore = s;
        if (s === 0) break;
      }
    }
    if ((samples & 255) === 0 && Date.now() - started > timeBudgetMs && best) break;
  }

  if (!best || bestScore > 0) {
    // Tight rules: search directly, first treating earlier pairs as off-limits.
    const strict = searchAssignment(ids, new Set([...forbidden, ...avoid]), style, rand);
    const candidate = strict ?? (best ? null : searchAssignment(ids, forbidden, style, rand));
    if (candidate) {
      const s = score(candidate);
      if (s < bestScore) {
        best = candidate;
        bestScore = s;
      }
    }
  }

  if (!best) {
    throw new ImpossibleDrawError(
      style === "circle"
        ? "These keep-apart rules make one big circle impossible. Remove a rule or switch to the classic draw."
        : "These keep-apart rules leave no valid draw. Remove one or two rules and try again.",
    );
  }

  return { pairs: best, repeats: bestScore >= 1_000_000 ? bestScore - 1_000_000 : bestScore, samples };
}

/** True if at least one valid draw exists under these rules. */
export function isDrawPossible(ids: readonly string[], exclusions: readonly (readonly [string, string])[], style: DrawStyle): boolean {
  if (ids.length < 3) return true; // checked again when drawing
  const forbidden = forbiddenSet(exclusions);
  for (let i = 0; i < 2000; i++) if (sampleOnce(ids, forbidden, style, cryptoRand)) return true;
  return searchAssignment(ids, forbidden, style, cryptoRand) !== null;
}

/**
 * Slip a newcomer into an existing draw without reshuffling everyone:
 * a random giver G now gives to the newcomer, and the newcomer gives to G's old match.
 * Only G's envelope changes. Keeps a single circle a single circle.
 */
export function insertPerson(
  pairs: Assignment,
  newcomer: string,
  forbidden: Set<string>,
  rand: Rand = cryptoRand,
): { pairs: Assignment; changedGiver: string } | null {
  const candidates = Object.keys(pairs).filter((g) => allowed(g, newcomer, forbidden) && allowed(newcomer, pairs[g], forbidden));
  if (!candidates.length) return null;
  const g = candidates[rand(candidates.length)];
  return { pairs: { ...pairs, [g]: newcomer, [newcomer]: pairs[g] }, changedGiver: g };
}

/**
 * Take someone out of an existing draw: their Santa inherits their match.
 * Returns null when that isn't possible (they were in a pair of two, or a rule forbids it).
 */
export function removePerson(pairs: Assignment, leaving: string, forbidden: Set<string>): { pairs: Assignment; changedGiver: string } | null {
  const santa = Object.keys(pairs).find((g) => pairs[g] === leaving);
  const match = pairs[leaving];
  if (!santa || !match || santa === match || !allowed(santa, match, forbidden)) return null;
  const next = { ...pairs, [santa]: match };
  delete next[leaving];
  return { pairs: next, changedGiver: santa };
}
