import { shuffle } from "../random.ts";
import { type Question, QUESTIONS_PER_DAY } from "./types.ts";

// At most one 红楼梦 question a day per mode, so they never crowd out the rest.
// Only 困难 has any.
const HONGLOUMENG_PER_DAY = 1;
// Where famous lines are mixed with ordinary ones (中等), at least this many a day are famous.
export const FAMOUS_PER_DAY = 4;

/**
 * Deals a shuffled deck into days, like cards, and reshuffles when it runs out.
 * No day uses the same poem twice. The deck is split into two fixed halves that
 * always take turns, so a question can't return until the other half is done.
 */
function deal(deck: Question[], perDay: number, day: number, seed: string) {
  // Leaves a few cards over, so the last days still have different poems to use.
  const days = Math.max(Math.floor(deck.length / perDay) - 1, 1);
  const cycle = Math.floor(day / days);
  const halves = shuffle(deck, seed);
  const middle = Math.ceil(deck.length / 2);
  const left = [
    ...shuffle(halves.slice(0, middle), `${seed}:${cycle}:a`),
    ...shuffle(halves.slice(middle), `${seed}:${cycle}:b`),
  ];
  let hand: Question[] = [];
  for (let d = 0; d <= day - cycle * days; d++) {
    hand = [];
    for (let i = 0; i < left.length && hand.length < perDay;) {
      if (hand.some((q) => q.poem === left[i].poem)) i++;
      else hand.push(...left.splice(i, 1));
    }
  }
  // Only needed if the leftover cards are all from poems already used that day.
  for (const q of shuffle(deck, `${seed}:${cycle}:extra`)) {
    if (hand.length >= perDay) break;
    if (!hand.some((h) => h.poem === q.poem)) hand.push(q);
  }
  return hand;
}

/** The ten questions for a day. The same inputs always give the same set. */
export function pickQuestions(
  questions: Question[],
  isHongloumeng: (question: Question) => boolean,
  day: number,
  seed: string,
): Question[] {
  const hongloumeng = questions.filter(isHongloumeng);
  const others = questions.filter((q) => !isHongloumeng(q));
  const fromHongloumeng = hongloumeng.length
    ? deal(hongloumeng, HONGLOUMENG_PER_DAY, day, `${seed}:hlm`)
    : [];
  const rest = QUESTIONS_PER_DAY - fromHongloumeng.length;
  const famous = others.filter((q) => q.famous);
  const plain = others.filter((q) => !q.famous);
  if (!famous.length || !plain.length)
    return shuffle(
      [...fromHongloumeng, ...deal(others, rest, day, `${seed}:others`)],
      `${seed}:${day}:order`,
    );
  // A famous line and an ordinary one can share a poem, so a few spare ordinary
  // lines are dealt to replace any that clash.
  const fromFamous = deal(famous, FAMOUS_PER_DAY, day, `${seed}:famous`);
  const taken = new Set([...fromHongloumeng, ...fromFamous].map((q) => q.poem));
  const fromPlain = deal(plain, rest, day, `${seed}:plain`)
    .filter((q) => !taken.has(q.poem))
    .slice(0, rest - fromFamous.length);
  return shuffle(
    [...fromHongloumeng, ...fromFamous, ...fromPlain],
    `${seed}:${day}:order`,
  );
}
