export const LEVELS = ["easy", "medium", "hard"] as const;
export type Level = (typeof LEVELS)[number];
export const isLevel = (value: unknown): value is Level =>
  LEVELS.includes(value as Level);

export const QUESTIONS_PER_DAY = 10;
export const MAX_GUESSES = 3;

/** How one guessed character compares with the answer. */
export type Mark = "correct" | "present" | "absent";

export type Poem = {
  id: string;
  title: string;
  author: string;
  dynasty: string;
  kind: string;
  lines: string[];
};

export type Question = {
  id: string;
  poem: string;
  level: string;
  before: string;
  answer: string;
  after: string;
  /** A famous line in 中等, which mixes them with ordinary lines. */
  famous?: boolean;
};

/** What the browser gets before a question is finished: never the answer. */
export type PublicQuestion = {
  id: string;
  before: string;
  after: string;
  length: number;
  clue: string;
};

export type DailySet = { date: string; questions: PublicQuestion[] };

/** Sent once a question is finished. */
export type Reveal = { answer: string; poem: Omit<Poem, "id"> };

export type GuessResult = { guess: string; marks: Mark[]; reveal?: Reveal };
