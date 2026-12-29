export const HINTS = 3;
/** A chain longer than this is refused by the server. */
export const MAX_CHAIN = 2000;

export type Step = {
  word: string;
  /** The sound of the last character, without its tone. */
  sound: string;
  /** The whole 成语 with tone marks. Games saved earlier lack it at first. */
  pinyin?: string;
  meaning: string;
  /** A sentence using it, for common ones only. */
  example?: string;
  /** The story behind it and the book that tells it, for well-known ones only. */
  story?: string;
  source?: string;
  by: "start" | "player" | "hint" | "site";
};

export type DailyStart = { date: string; seed: string; start: Step };

export type PlayRequest = {
  seed: string;
  /** Every 成语 so far, oldest first. */
  chain: string[];
  action: "play" | "hint" | "giveUp";
  word?: string;
};

export type PlayResult =
  | { ok: false; reason: "unknown" | "sound" | "used"; word: string }
  /** `reply` is null when the site has no answer left, so the player wins. */
  | { ok: true; played: Step; reply: Step | null };

export type GiveUpResult = { options: Step[] };

/** What the site currently says about a 成语, keyed by the 成语. */
export type Descriptions = Record<
  string,
  Pick<Step, "pinyin" | "meaning" | "example" | "story" | "source">
>;
