import type { GuessResult, Level, Reveal } from "./types";

export type Answer = {
  id: string;
  guesses: Pick<GuessResult, "guess" | "marks">[];
  status: "playing" | "solved" | "missed";
  reveal?: Reveal;
};

export type Streak = { last: string; count: number; best: number };

const progressKey = (date: string, level: Level) => `poetry:${date}:${level}`;
const STREAK_KEY = "poetry:streak";

// Saving can fail (private browsing, full storage); the game still works without it.
function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export const loadProgress = (date: string, level: Level) =>
  read<Answer[]>(progressKey(date, level));

export function saveProgress(date: string, level: Level, answers: Answer[]) {
  // Only today's games are needed.
  try {
    for (const key of Object.keys(localStorage))
      if (/^poetry:\d/.test(key) && !key.startsWith(`poetry:${date}`))
        localStorage.removeItem(key);
  } catch {}
  write(progressKey(date, level), answers);
}

const dayBefore = (date: string) =>
  new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);

/** Counts a finished game. Any mode keeps the streak going; a day counts once. */
export function nextStreak(old: Streak | null, date: string): Streak {
  if (old && old.last >= date) return old;
  const count = old?.last === dayBefore(date) ? old.count + 1 : 1;
  return { last: date, count, best: Math.max(count, old?.best ?? 0) };
}

export const recordFinish = (date: string) =>
  write(STREAK_KEY, nextStreak(read<Streak>(STREAK_KEY), date));

/** The streak as of `date`: zero once a day has been missed. */
export function currentStreak(date: string): number {
  const streak = read<Streak>(STREAK_KEY);
  if (!streak) return 0;
  return streak.last >= dayBefore(date) ? streak.count : 0;
}
