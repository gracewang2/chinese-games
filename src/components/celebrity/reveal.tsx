"use client";

import type { CSSProperties } from "react";
import { ShareButton } from "@/components/share-button";
import { HINTS } from "@/lib/celebrity/types";
import { strings } from "@/lib/strings";
import type { Saved } from "./celebrity-game";

const text = { ...strings.common, ...strings.celebrity };

export function Reveal({
  date,
  game,
  animate,
  streak,
}: {
  date: string;
  game: Saved;
  animate: boolean;
  streak: number;
}) {
  const answer = game.answer!;
  const solved = game.status === "solved";
  const used = solved ? game.hints.length : 0;
  const stampAt = 300;
  const delay = (ms: number): CSSProperties =>
    animate ? { animationDelay: `${ms}ms` } : { animation: "none" };

  const squares =
    "⬛".repeat(Math.max(used - 1, 0)) +
    (solved ? "🟩" : "") +
    "⬜".repeat(HINTS - Math.max(used, 0));
  const shareText = [
    `${strings.siteName} · ${text.name} ${date}`,
    solved
      ? `${squares} ${text.shareSolved(used)}`
      : `${"🟥".repeat(HINTS)} ${text.shareMissed}`,
    `${window.location.origin}/celebrity`,
  ].join("\n");

  return (
    <div className="flex flex-col gap-6">
      <section className="relative flex flex-col items-center gap-3 overflow-hidden rounded-sm border border-line bg-paper-light px-6 pt-8 pb-7 text-center">
        <p className="anim-rise text-ink-soft" style={delay(0)}>
          {solved ? text.praise[used - 1] : text.missed}
        </p>

        <div className="relative flex items-center justify-center py-2">
          <h2
            className="anim-rise text-5xl font-semibold tracking-[0.15em] sm:text-6xl"
            style={delay(0)}
          >
            {answer.name}
          </h2>
        </div>

        <p className="anim-rise text-ink-soft" style={delay(stampAt)}>
          {answer.region} · {answer.era.replace("s", " 年代")}成名
          {answer.aliases.length > 0 &&
            ` · ${text.aliases} ${answer.aliases.join("、")}`}
        </p>

        <span
          aria-label={solved ? text.solvedSeal : text.missedSeal}
          className={`anim-stamp absolute top-4 right-4 flex size-16 flex-col items-center justify-center rounded-md border-[3px] text-xl leading-tight font-semibold sm:size-20 sm:text-2xl ${
            solved
              ? "border-cinnabar text-cinnabar"
              : "border-ink-soft text-ink-soft"
          }`}
          style={delay(stampAt)}
        >
          {[...(solved ? text.solvedSeal : text.missedSeal)].map((c) => (
            <span key={c}>{c}</span>
          ))}
        </span>
      </section>

      <div className="flex flex-col items-center gap-3 text-center">
        <p className="text-lg">
          {solved ? text.solvedIn(used) : text.shareMissed}
        </p>
        <p aria-hidden className="text-2xl tracking-widest">
          {solved ? squares : "🟥".repeat(HINTS)}
        </p>
        {streak > 0 && <p className="text-ink-soft">{text.streak(streak)}</p>}
        <ShareButton shareText={shareText} />
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm tracking-widest text-ink-soft">
          {text.allHints}
        </h2>
        <ol className="flex flex-col gap-2">
          {answer.hints.map((hint, i) => {
            const guesses = game.attempts.filter((a) => a.hint === i + 1);
            const hit = solved && i === used - 1;
            return (
              <li
                key={i}
                className={`flex flex-col gap-1 rounded-sm border px-4 py-3 ${
                  hit
                    ? "border-correct bg-paper-light"
                    : i < game.hints.length
                      ? "border-line bg-paper-light"
                      : "border-dashed border-line"
                }`}
              >
                <div className="flex gap-3">
                  <span className="shrink-0 text-sm leading-7 text-cinnabar">
                    {text.hintLabel(i + 1)}
                  </span>
                  <span className="text-lg leading-7">{hint}</span>
                  {hit && (
                    <span className="ml-auto shrink-0 text-sm leading-7 text-correct">
                      {text.solvedAt}
                    </span>
                  )}
                </div>
                {guesses.length > 0 && (
                  <p className="pl-12 text-sm text-ink-soft">
                    {guesses.map((g) => g.guess ?? text.skipped).join("、")}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
