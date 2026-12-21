import "server-only";
import { Converter } from "opencc-js/t2cn";
import data from "@/data/poems.json";
import { puzzleDay } from "@/lib/daily";
import { markGuess, onlyHan, safeTitle } from "./rules";
import { pickQuestions } from "./schedule";
import {
  type DailySet,
  type GuessResult,
  LEVELS,
  type Level,
  type Poem,
  type PublicQuestion,
  type Question,
  type Reveal,
} from "./types";

const toSimplified = Converter({ from: "t", to: "cn" });
const questions: Question[] = data.questions;
const poems = new Map<string, Poem>(data.poems.map((p) => [p.id, p]));
const byId = new Map(questions.map((q) => [q.id, q]));
const byLevel = Object.fromEntries(
  LEVELS.map((level) => [level, questions.filter((q) => q.level === level)]),
) as Record<Level, Question[]>;

const poemOf = (q: Question) => poems.get(q.poem)!;
const isHongloumeng = (q: Question) => poemOf(q).author === "曹雪芹";

// Every level shows the poet, and the title too unless it would give the answer away.
function clue(q: Question): string {
  const { title, author, dynasty } = poemOf(q);
  const poet = `${dynasty} · ${author}`;
  const safe = safeTitle(title, q.answer);
  return safe ? `《${safe}》 ${poet}` : poet;
}

const toPublic = (q: Question): PublicQuestion => ({
  id: q.id,
  before: q.before,
  after: q.after,
  length: [...q.answer].length,
  clue: clue(q),
});

/** Today's set, or a set made from `testSeed` in test mode. */
export function getSet(level: Level, now: Date, testSeed?: string): DailySet {
  const { date, day } = puzzleDay(now);
  const picked = testSeed
    ? pickQuestions(
        byLevel[level],
        isHongloumeng,
        0,
        `test:${level}:${testSeed}`,
      )
    : pickQuestions(byLevel[level], isHongloumeng, day, level);
  return { date, questions: picked.map(toPublic) };
}

export function getReveal(id: string): Reveal | null {
  const q = byId.get(id);
  if (!q) return null;
  const { title, author, dynasty, kind, lines } = poemOf(q);
  return { answer: q.answer, poem: { title, author, dynasty, kind, lines } };
}

/** Marks a guess. Returns null if the question or the guess length is wrong. */
export function checkGuess(
  id: string,
  input: string,
  isLast: boolean,
): GuessResult | null {
  const answer = byId.get(id)?.answer;
  if (!answer) return null;
  const typed = [...onlyHan(input)];
  const expected = [...answer];
  if (typed.length !== expected.length) return null;
  // Accept Traditional input, but leave characters that already match alone.
  const simplified = [...toSimplified(typed.join(""))];
  const guess = typed
    .map((c, i) => (c === expected[i] ? c : (simplified[i] ?? c)))
    .join("");
  const marks = markGuess(guess, answer);
  const done = isLast || marks.every((m) => m === "correct");
  return { guess, marks, ...(done && { reveal: getReveal(id)! }) };
}
