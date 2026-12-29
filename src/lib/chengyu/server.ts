import "server-only";
import { Converter } from "opencc-js/t2cn";
import data from "@/data/chengyu.json";
import { puzzleDay } from "@/lib/daily";
import { randomFrom } from "@/lib/random";
import { createEngine, type Entry, pickStart } from "./engine";
import { toPinyin } from "./pinyin";
import type {
  DailyStart,
  Descriptions,
  GiveUpResult,
  PlayRequest,
  PlayResult,
  Step,
} from "./types";

const toSimplified = Converter({ from: "t", to: "cn" });
const engine = createEngine(data.words, data);

const toStep = (e: Entry, by: Step["by"]): Step => ({
  word: e.word,
  sound: e.last,
  pinyin: toPinyin(e.word, e.first, e.last),
  meaning: e.meaning,
  ...(e.example && { example: e.example }),
  ...(e.source && { source: e.source }),
  ...(e.story && { story: e.story }),
  by,
});

/** Today's opening 成语, or one made from `testSeed` in test mode. */
export function getStart(now: Date, testSeed?: string): DailyStart {
  const { date, day } = puzzleDay(now);
  const word = testSeed
    ? data.starts[Math.floor(randomFrom(testSeed)() * data.starts.length)]
    : pickStart(data.starts, day);
  return {
    date,
    seed: testSeed ?? date,
    start: toStep(engine.entries.get(word)!, "start"),
  };
}

/** Today's meanings, examples and stories, so a saved game shows the latest wording. */
export const describe = (words: string[]): Descriptions =>
  Object.fromEntries(
    words.flatMap((word) => {
      const e = engine.entries.get(word);
      if (!e) return [];
      const { pinyin, meaning, example, source, story } = toStep(e, "site");
      return [[word, { pinyin, meaning, example, source, story }]];
    }),
  );

/** Takes the player's turn and answers it. Returns null if the chain is not valid. */
export function play({
  chain,
  action,
  word: typed = "",
}: PlayRequest): PlayResult | GiveUpResult | null {
  const previous = engine.entries.get(chain.at(-1) ?? "");
  if (!previous) return null;
  const used = new Set(chain);
  if (action === "giveUp")
    return {
      options: engine.examples(previous, used, 3).map((e) => toStep(e, "site")),
    };

  let next: Entry | null | undefined;
  if (action === "hint") {
    next = engine.pick(previous, used, Math.random);
    // Every 成语 that would follow may be unusual; any answer is better than none.
    next ??= engine.examples(previous, used, 1)[0];
    if (!next) return null;
  } else {
    const word = (typed.match(/\p{Script=Han}/gu) ?? []).join("");
    next = engine.entries.get(word) ?? engine.entries.get(toSimplified(word));
    if (!next) return { ok: false, reason: "unknown", word };
    if (used.has(next.word))
      return { ok: false, reason: "used", word: next.word };
    if (!engine.connects(previous, next))
      return { ok: false, reason: "sound", word: next.word };
  }
  used.add(next.word);
  // A fresh random choice each time, so the same 成语 doesn't always get the same reply.
  const reply = engine.pick(next, used, Math.random);
  return {
    ok: true,
    played: toStep(next, action === "hint" ? "hint" : "player"),
    reply: reply && toStep(reply, "site"),
  };
}
