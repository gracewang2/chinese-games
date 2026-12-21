import { shuffle } from "../random.ts";

export type Entry = {
  word: string;
  first: string;
  last: string;
  frequency: number;
  meaning: string;
  source: string;
  story: string;
  example: string;
  /** The player may use it, but the site never answers or hints with it. */
  quiet: boolean;
};

// How often a 成语 appears in the THUOCL counts.
const COMMON = 300;
const KNOWN = 20;
/** The site avoids replies that leave the player fewer common answers than this. */
const ENOUGH = 3;

// Characters that people really do say both ways in 成语.
const TWO_READINGS: Record<string, string[]> = {
  血: ["xue", "xie"],
  熟: ["shu", "shou"],
  薄: ["bo", "bao"],
  露: ["lu", "lou"],
  剥: ["bo", "bao"],
  壳: ["ke", "qiao"],
  削: ["xue", "xiao"],
  嚼: ["jue", "jiao"],
  谁: ["shui", "shei"],
  给: ["ji", "gei"],
};
const sounds = (char: string, sound: string) => TWO_READINGS[char] ?? [sound];
const lastChar = (word: string) => [...word].at(-1)!;

export function createEngine(
  rows: string[],
  {
    stories = [],
    quiet = [],
    sentences = [],
  }: { stories?: string[]; quiet?: string[]; sentences?: string[] } = {},
) {
  const entries = new Map<string, Entry>();
  const byFirst = new Map<string, Entry[]>();
  for (const row of rows) {
    const [word, first, last, frequency, meaning] = row.split("|");
    const entry = {
      word,
      first,
      last,
      frequency: Number(frequency),
      meaning,
      source: "",
      story: "",
      example: "",
      quiet: false,
    };
    entries.set(word, entry);
    const group = byFirst.get(first);
    if (group) group.push(entry);
    else byFirst.set(first, [entry]);
  }
  for (const row of stories) {
    const [word, source, story] = row.split("|");
    Object.assign(entries.get(word)!, { source, story });
  }
  for (const row of sentences) {
    const [word, example] = row.split("|");
    entries.get(word)!.example = example;
  }
  // Vulgar or crude: the player may use them, the site never offers them.
  for (const word of quiet) entries.get(word)!.quiet = true;
  const startingWith = (sound: string) => byFirst.get(sound) ?? [];

  /** Same character or same sound; tones don't matter. */
  function connects(previous: Entry, next: Entry): boolean {
    const end = lastChar(previous.word);
    const start = [...next.word][0];
    if (end === start) return true;
    const wanted = sounds(end, previous.last);
    return sounds(start, next.first).some((s) => wanted.includes(s));
  }

  /**
   * Picks a familiar four-character 成语 that follows `previous` and leaves the
   * player plenty to answer with. Falls back to rarer ones, then gives up (null).
   * `random` chooses among the suitable ones: Math.random on the site, a seeded
   * generator in tests.
   */
  function pick(
    previous: Entry,
    used: Set<string>,
    random: () => number,
  ): Entry | null {
    const cache = new Map<string, number>();
    const answersAfter = (sound: string, least: number) => {
      const key = `${sound}:${least}`;
      let count = cache.get(key);
      if (count === undefined) {
        count = startingWith(sound).filter(
          (e) => e.frequency >= least && !used.has(e.word),
        ).length;
        cache.set(key, count);
      }
      return count;
    };
    const candidates = startingWith(previous.last).filter(
      (e) =>
        !used.has(e.word) && e.meaning && !e.quiet && [...e.word].length === 4,
    );
    for (const least of [COMMON, KNOWN, 0]) {
      const good = candidates.filter(
        (e) =>
          e.frequency >= least &&
          // The word itself may start with its own last sound, so ask for one spare.
          answersAfter(e.last, COMMON) > ENOUGH,
      );
      if (good.length) return good[Math.floor(random() * good.length)];
    }
    // Otherwise the reply that leaves the most, as long as it leaves something.
    const spare = (e: Entry) =>
      answersAfter(e.last, 0) - (e.first === e.last ? 1 : 0);
    const best = candidates
      .filter((e) => spare(e) > 0)
      .sort((a, b) => spare(b) - spare(a))[0];
    return best ?? null;
  }

  /** A few familiar answers the player could have given. */
  const examples = (previous: Entry, used: Set<string>, count: number) =>
    startingWith(previous.last)
      .filter((e) => !used.has(e.word) && e.meaning && !e.quiet)
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, count);

  return { entries, connects, pick, examples };
}

/** Each day's opening 成语: one fixed shuffled order, so none repeats until all are used. */
export const pickStart = (starts: string[], day: number) =>
  shuffle(starts, "chengyu")[day % starts.length];
