export const HINTS = 6;

export type Person = {
  name: string;
  /** Other accepted answers, such as English names and nicknames. */
  aliases: string[];
  region: string;
  /** The decade they became famous, such as "1990s". */
  era: string;
  /** Six hints, from hardest to easiest. */
  hints: string[];
};

/** Today's puzzle as the player first sees it: the answer stays on the server. */
export type DailyPuzzle = { date: string; seed: string; firstHint: string };

export type GuessRequest = {
  seed: string;
  /** How many hints the player can already see (1–6). */
  shown: number;
  action: "guess" | "skip" | "giveUp";
  guess?: string;
};

export type Answer = Pick<
  Person,
  "name" | "aliases" | "region" | "era" | "hints"
>;

export type GuessResult =
  | { correct: true; answer: Answer }
  /** A wrong guess or a skip: the next hint, or the answer once all six are used. */
  | { correct: false; nextHint?: string; answer?: Answer };
