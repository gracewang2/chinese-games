import { type Question, QUESTIONS_PER_DAY } from "./types.ts";

// At most one 红楼梦 question a day per mode, so they never crowd out the rest.
// 简单 has none in its list.
const HONGLOUMENG_PER_DAY = 1;

function randomFrom(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], seed: string): T[] {
  const random = randomFrom(seed);
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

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
    for (let i = 0; i < left.length && hand.length < perDay; ) {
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
  return shuffle(
    [...fromHongloumeng, ...deal(others, rest, day, `${seed}:others`)],
    `${seed}:${day}:order`,
  );
}
