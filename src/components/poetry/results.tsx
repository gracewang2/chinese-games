"use client";

import Link from "next/link";
import { ShareButton } from "@/components/share-button";
import type { Answer } from "@/lib/poetry/progress";
import type { Level } from "@/lib/poetry/types";
import { strings } from "@/lib/strings";

const text = { ...strings.common, ...strings.poetry };
const emoji = (a: Answer) =>
  a.status === "solved" ? ["🟩", "🟨", "🟧"][a.guesses.length - 1] : "⬛";

export function Results({
  level,
  date,
  answers,
  streak,
}: {
  level: Level;
  date: string;
  answers: Answer[];
  streak: number;
}) {
  const score = answers.filter((a) => a.status === "solved").length;
  const row = answers.map(emoji).join("");
  const shareText = [
    `${strings.siteName} · ${text.name}（${text.levels[level].name}）${date}`,
    `${score} / ${answers.length}`,
    row,
    `${window.location.origin}/poetry`,
  ].join("\n");

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <h1 className="text-2xl font-semibold tracking-widest">
        {text.resultTitle}
      </h1>
      <p className="text-5xl font-semibold">
        {score}
        <span className="text-2xl text-ink-soft"> / {answers.length}</span>
      </p>
      <p aria-hidden className="text-xl tracking-wider">
        {row}
      </p>
      <p className="text-sm text-ink-soft">
        🟩 {text.solvedIn(1)}　🟨 {text.solvedIn(2)}　🟧 {text.solvedIn(3)}　⬛{" "}
        {text.notSolved}
      </p>
      {streak > 0 && <p className="text-ink-soft">{text.streak(streak)}</p>}
      <ShareButton shareText={shareText} />
      <ol className="w-full divide-y divide-line border-y border-line text-left">
        {answers.map((a) => (
          <li key={a.id} className="flex justify-between gap-4 py-2.5">
            <span>
              {emoji(a)} {a.reveal?.answer}
            </span>
            <span className="text-right text-sm text-ink-soft">
              {a.reveal?.poem.author}《{a.reveal?.poem.title}》
            </span>
          </li>
        ))}
      </ol>
      <Link
        href="/poetry"
        className="text-cinnabar underline-offset-4 hover:underline"
      >
        {text.otherLevels}
      </Link>
    </div>
  );
}
