import { randomFrom } from "../random.ts";

/** Hong Kong and Taiwan stars, and those famous since 2010, come up about twice as early. */
export function weightOf(person: { region: string; era: string }): number {
  const hkTw = person.region === "香港" || person.region === "台湾";
  const recent = person.era >= "2010s";
  return hkTw || recent ? 2 : 1;
}

/** Nobody from the end of one cycle appears this early in the next. */
const GAP = 60;

/**
 * Everyone once per cycle, in a weighted random order: a heavier person tends to
 * come earlier in the cycle, so over any few months they turn up about twice as
 * often. Nobody repeats within a cycle.
 */
function cycleOrder<T>(people: T[], weights: number[], seed: string): number[] {
  const random = randomFrom(seed);
  // Weighted shuffle: sort by -ln(u) / weight (Efraimidis–Spirakis).
  return people
    .map((_, i) => ({ i, key: -Math.log(1 - random()) / weights[i] }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.i);
}

/** The index of the person for a day. The same inputs always give the same answer. */
export function pickPerson<T>(
  people: T[],
  weigh: (person: T) => number,
  day: number,
  seed: string,
): number {
  const weights = people.map(weigh);
  const n = people.length;
  const cycle = Math.floor(day / n);
  const order = cycleOrder(people, weights, `${seed}:${cycle}`);
  if (cycle > 0 && n > GAP * 2) {
    // Move anyone who closed the last cycle away from the start of this one.
    const lastTail = new Set(
      cycleOrder(people, weights, `${seed}:${cycle - 1}`).slice(-GAP),
    );
    const early = order.slice(0, GAP);
    const clash = early.filter((i) => lastTail.has(i));
    const kept = early.filter((i) => !lastTail.has(i));
    const rest = order.slice(GAP);
    order.splice(
      0,
      n,
      ...kept,
      ...rest.slice(0, clash.length),
      ...clash,
      ...rest.slice(clash.length),
    );
  }
  return order[day - cycle * n];
}
