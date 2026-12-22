import "server-only";
import { Converter } from "opencc-js/t2cn";
import data from "@/data/celebrities.json";
import { puzzleDay } from "@/lib/daily";
import { randomFrom } from "@/lib/random";
import { TEST_MODE } from "@/lib/test-mode";
import { isMatch } from "./match";
import { pickPerson, weightOf } from "./schedule";
import {
  type Answer,
  type DailyPuzzle,
  type GuessRequest,
  type GuessResult,
  HINTS,
  type Person,
} from "./types";

const toSimplified = Converter({ from: "t", to: "cn" });
const people: Person[] = data.people;
const TEST_PREFIX = "test:";

/** The person behind a puzzle seed: a date for daily puzzles, or a test seed. */
function personFor(seed: string, now: Date): Person | null {
  if (seed.startsWith(TEST_PREFIX)) {
    if (!TEST_MODE) return null;
    return people[Math.floor(randomFrom(seed)() * people.length)];
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(seed)) return null;
  const today = puzzleDay(now);
  // Past days are fine (a tab left open overnight); future ones would leak answers.
  if (seed > today.date) return null;
  const day = Date.parse(`${seed}T00:00:00Z`) / 86_400_000;
  return people[pickPerson(people, weightOf, day, "celebrity")];
}

/** Today's puzzle, or one made from `testSeed` in test mode. */
export function getPuzzle(now: Date, testSeed?: string): DailyPuzzle {
  const { date } = puzzleDay(now);
  const seed = testSeed ? `${TEST_PREFIX}${testSeed}` : date;
  return { date, seed, firstHint: personFor(seed, now)!.hints[0] };
}

const toAnswer = ({ name, aliases, region, era, hints }: Person): Answer => ({
  name,
  aliases,
  region,
  era,
  hints,
});

/** Checks a guess, or skips to the next hint. Returns null for a bad request. */
export function play(
  { seed, shown, action, guess = "" }: GuessRequest,
  now: Date,
): GuessResult | null {
  const person = personFor(seed, now);
  if (!person) return null;
  if (action === "giveUp") return { correct: false, answer: toAnswer(person) };
  if (action === "guess" && isMatch(guess, person, toSimplified))
    return { correct: true, answer: toAnswer(person) };
  // A wrong guess and a skip both cost a hint; after the last one, the game is over.
  return shown >= HINTS
    ? { correct: false, answer: toAnswer(person) }
    : { correct: false, nextHint: person.hints[shown] };
}
