import { describe, expect, it } from "vitest";
import { draw, forbiddenSet, insertPerson, isDrawPossible, pairKey, removePerson, type Assignment } from "./draw-engine";

const people = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

function cycleCount(pairs: Assignment) {
  const seen = new Set<string>();
  let cycles = 0;
  for (const start of Object.keys(pairs)) {
    if (seen.has(start)) continue;
    cycles++;
    let cur = start;
    while (!seen.has(cur)) {
      seen.add(cur);
      cur = pairs[cur];
    }
  }
  return cycles;
}

function assertValid(pairs: Assignment, ids: string[], exclusions: [string, string][] = []) {
  const forbidden = forbiddenSet(exclusions);
  expect(Object.keys(pairs).sort()).toEqual([...ids].sort());
  expect(Object.values(pairs).sort()).toEqual([...ids].sort());
  for (const [g, r] of Object.entries(pairs)) {
    expect(g).not.toBe(r);
    expect(forbidden.has(pairKey(g, r))).toBe(false);
  }
}

describe("draw", () => {
  it("never lets anyone draw themselves and gives everyone exactly one giftee", () => {
    for (let n = 3; n <= 25; n++) {
      const ids = people(n);
      for (let k = 0; k < 40; k++) assertValid(draw({ ids, exclusions: [], style: "classic" }).pairs, ids);
    }
  });

  it("respects keep-apart rules in both directions", () => {
    const ids = people(8);
    const exclusions: [string, string][] = [
      ["p0", "p1"],
      ["p2", "p3"],
      ["p4", "p5"],
    ];
    for (let k = 0; k < 500; k++) assertValid(draw({ ids, exclusions, style: "classic" }).pairs, ids, exclusions);
  });

  it("is uniform: every valid assignment of 4 people shows up about equally often", () => {
    // 4 people have exactly 9 valid draws (derangements).
    const ids = people(4);
    const counts = new Map<string, number>();
    const runs = 45_000;
    for (let k = 0; k < runs; k++) {
      const { pairs } = draw({ ids, exclusions: [], style: "classic" });
      const sig = ids.map((g) => pairs[g]).join(",");
      counts.set(sig, (counts.get(sig) ?? 0) + 1);
    }
    expect(counts.size).toBe(9);
    const expected = runs / 9;
    // Chi-square with 8 degrees of freedom; 26.12 is the 0.1% critical value.
    const chi = [...counts.values()].reduce((s, c) => s + (c - expected) ** 2 / expected, 0);
    expect(chi).toBeLessThan(26.12);
  });

  it("one-big-circle style always forms a single loop", () => {
    for (let n = 3; n <= 20; n++) {
      const ids = people(n);
      const { pairs } = draw({ ids, exclusions: [], style: "circle" });
      assertValid(pairs, ids);
      expect(cycleCount(pairs)).toBe(1);
    }
  });

  it("a redraw shares no pairs with the previous draw when that is possible", () => {
    for (let n = 3; n <= 12; n++) {
      const ids = people(n);
      for (let k = 0; k < 30; k++) {
        const first = draw({ ids, exclusions: [], style: "classic" }).pairs;
        const avoid = new Set(Object.entries(first).map(([g, r]) => pairKey(g, r)));
        const second = draw({ ids, exclusions: [], style: "classic", avoid, previous: first });
        expect(second.repeats).toBe(0);
        for (const g of ids) expect(second.pairs[g]).not.toBe(first[g]);
      }
    }
  });

  it("never returns the identical result even when only two valid draws exist", () => {
    // Three people in a circle: only A>B>C>A and A>C>B>A are possible.
    const ids = people(3);
    for (let k = 0; k < 200; k++) {
      const first = draw({ ids, exclusions: [], style: "circle" }).pairs;
      const avoid = new Set(Object.entries(first).map(([g, r]) => pairKey(g, r)));
      const second = draw({ ids, exclusions: [], style: "circle", avoid, previous: first }).pairs;
      expect(ids.some((g) => second[g] !== first[g])).toBe(true);
    }
  });

  it("explains impossible rules instead of looping forever", () => {
    const ids = people(3);
    expect(() => draw({ ids, exclusions: [["p0", "p1"], ["p0", "p2"]], style: "classic" })).toThrow(/no valid draw/);
    expect(isDrawPossible(ids, [["p0", "p1"], ["p0", "p2"]], "classic")).toBe(false);
    expect(isDrawPossible(people(6), [["p0", "p1"]], "circle")).toBe(true);
  });

  it("finds a draw under tight rules where random sampling rarely succeeds", () => {
    const ids = people(10);
    // Everyone may only give to the next or the one after: very few valid results.
    const exclusions: [string, string][] = [];
    for (let i = 0; i < 10; i++)
      for (let j = i + 1; j < 10; j++) {
        const d = (j - i + 10) % 10;
        if (d !== 1 && d !== 2 && d !== 8 && d !== 9) exclusions.push([`p${i}`, `p${j}`]);
      }
    const { pairs } = draw({ ids, exclusions, style: "classic", maxSamples: 500 });
    assertValid(pairs, ids, exclusions);
  });
});

describe("late changes", () => {
  it("slips a newcomer in by changing only one envelope", () => {
    const ids = people(6);
    const { pairs } = draw({ ids, exclusions: [], style: "circle" });
    const res = insertPerson(pairs, "new", forbiddenSet([]))!;
    assertValid(res.pairs, [...ids, "new"]);
    expect(cycleCount(res.pairs)).toBe(1);
    const changed = ids.filter((g) => res.pairs[g] !== pairs[g]);
    expect(changed).toEqual([res.changedGiver]);
  });

  it("removes someone by handing their match to their Santa", () => {
    const ids = people(6);
    const { pairs } = draw({ ids, exclusions: [], style: "circle" });
    const res = removePerson(pairs, "p2", forbiddenSet([]))!;
    assertValid(res.pairs, ids.filter((x) => x !== "p2"));
  });
});
