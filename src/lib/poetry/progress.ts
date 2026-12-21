import * as storage from "@/lib/storage";
import type { GuessResult, Level, Reveal } from "./types";

export type Answer = {
  id: string;
  guesses: Pick<GuessResult, "guess" | "marks">[];
  status: "playing" | "solved" | "missed";
  reveal?: Reveal;
};

export const loadProgress = (date: string, level: Level) =>
  storage.read<Answer[]>(`poetry:${date}:${level}`);

export const saveProgress = (date: string, level: Level, answers: Answer[]) =>
  storage.saveDay("poetry", date, `:${level}`, answers);

// Any mode keeps the streak going.
export const recordFinish = (date: string) =>
  storage.recordFinish("poetry", date);
export const currentStreak = (date: string) =>
  storage.currentStreak("poetry", date);
