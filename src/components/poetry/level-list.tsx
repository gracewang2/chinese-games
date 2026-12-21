"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { puzzleDay } from "@/lib/daily";
import { currentStreak, loadProgress } from "@/lib/poetry/progress";
import { LEVELS, type Level, QUESTIONS_PER_DAY } from "@/lib/poetry/types";
import { strings } from "@/lib/strings";
import { TEST_MODE } from "@/lib/test-mode";

const text = strings.poetry;

function levelStatus(date: string, level: Level) {
  const done = (loadProgress(date, level) ?? []).filter(
    (a) => a.status !== "playing",
  );
  if (done.length === QUESTIONS_PER_DAY)
    return text.finished(done.filter((a) => a.status === "solved").length);
  return done.length ? text.inProgress(done.length) : text.notStarted;
}

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 10_000);
  window.addEventListener("storage", onChange);
  return () => {
    clearInterval(timer);
    window.removeEventListener("storage", onChange);
  };
}

// Joined into one string so React can tell whether anything changed.
function getStatus() {
  const { date } = puzzleDay(new Date());
  const streak = currentStreak(date);
  return [
    streak ? strings.common.streak(streak) : "",
    ...LEVELS.map((level) => levelStatus(date, level)),
  ].join("|");
}

export function LevelList() {
  // Saved progress is only known in the browser.
  const [streak, ...statuses] = useSyncExternalStore(
    subscribe,
    getStatus,
    () => "",
  ).split("|");

  return (
    <div className="flex flex-col gap-4">
      {LEVELS.map((level, i) => (
        <Link
          key={level}
          href={`/poetry/${level}`}
          className="flex items-center justify-between gap-4 rounded-sm border border-line bg-paper-light p-5 transition-colors hover:border-cinnabar"
        >
          <span className="flex flex-col gap-1">
            <span className="text-xl font-semibold tracking-wider">
              {text.levels[level].name}
            </span>
            <span className="text-ink-soft">
              {text.levels[level].description}
            </span>
          </span>
          <span className="text-sm whitespace-nowrap text-cinnabar">
            {statuses[i]}
          </span>
        </Link>
      ))}
      <p className="min-h-6 text-center text-ink-soft">{streak}</p>
      {TEST_MODE && (
        <p className="text-center text-sm text-ink-soft">
          {text.startTest}：
          {LEVELS.map((level) => (
            <Link
              key={level}
              href={`/poetry/${level}?test=1`}
              className="mx-1 text-cinnabar underline underline-offset-4"
            >
              {text.levels[level].name}
            </Link>
          ))}
        </p>
      )}
    </div>
  );
}
