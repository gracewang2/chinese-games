import type { Mark } from "./types";

/** Keeps only Chinese characters, so punctuation and spaces never count. */
export const onlyHan = (text: string) =>
  (text.match(/\p{Script=Han}/gu) ?? []).join("");

// Pairs that editions and keyboards use interchangeably.
const SAME = new Map([
  ["著", "着"],
  ["唯", "惟"],
  ["馀", "余"],
]);
const base = (char: string) => SAME.get(char) ?? char;

/** Marks each character. A character is "present" only as often as the answer has it. */
export function markGuess(guess: string, answer: string): Mark[] {
  const g = [...guess].map(base);
  const a = [...answer].map(base);
  const unused = a.filter((char, i) => char !== g[i]);
  return g.map((char, i) => {
    if (char === a[i]) return "correct";
    const at = unused.indexOf(char);
    if (at === -1) return "absent";
    unused.splice(at, 1);
    return "present";
  });
}

/**
 * The clue for a title must not contain the answer: many 词 are named after
 * their first line (如梦令·昨夜雨疏风骤).
 */
export function safeTitle(title: string, answer: string): string | null {
  if (!title.includes(answer)) return title;
  const tune = title.split("·")[0];
  return tune.includes(answer) ? null : tune;
}
