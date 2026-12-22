"use client";

import { type FormEvent, useRef, useState } from "react";
import Link from "next/link";
import { DailyLoader } from "@/components/daily-loader";
import {
  type Answer,
  type DailyPuzzle,
  type GuessRequest,
  type GuessResult,
  HINTS,
} from "@/lib/celebrity/types";
import { request } from "@/lib/request";
import { currentStreak, read, recordFinish, saveDay } from "@/lib/storage";
import { strings } from "@/lib/strings";
import { Reveal } from "./reveal";

const text = { ...strings.common, ...strings.celebrity };
const primary =
  "rounded-sm bg-cinnabar px-5 py-2.5 text-lg text-paper-light disabled:opacity-50";
const link =
  "py-1 text-ink-soft underline underline-offset-4 disabled:opacity-50";

/** One wrong guess or skip, and which hint it was made on (1–6). */
export type Attempt = { guess: string | null; hint: number };

export type Saved = {
  /** Shows the hints the player has seen, so they come back after a reload. */
  hints: string[];
  attempts: Attempt[];
  status: "playing" | "solved" | "missed";
  answer?: Answer;
};

export function CelebrityGame() {
  return (
    <DailyLoader<DailyPuzzle>
      api="/api/celebrity/daily"
      path="/celebrity"
      newGame={text.newTestGame}
    >
      {(daily, isTest) => <Game daily={daily} isTest={isTest} />}
    </DailyLoader>
  );
}

const sameName = (a: string, b: string) =>
  a.replace(/\s/g, "").toLowerCase() === b.replace(/\s/g, "").toLowerCase();

function Game({ daily, isTest }: { daily: DailyPuzzle; isTest: boolean }) {
  const { date, seed, firstHint } = daily;
  const [game, setGame] = useState<Saved>(() => {
    const saved = isTest ? null : read<Saved>(`celebrity:${date}`);
    // Ignore a saved game for a different puzzle (the data may have changed).
    return saved?.hints?.[0] === firstHint
      ? saved
      : { hints: [firstHint], attempts: [], status: "playing" };
  });
  // Only a game finished on this visit gets the reveal animation.
  const [justFinished, setJustFinished] = useState(false);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  /** Tells the player their last guess was wrong; cleared when they type again. */
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const inputBox = useRef<HTMLInputElement>(null);

  const shown = game.hints.length;

  function update(next: Saved) {
    setGame(next);
    if (next.status !== "playing") setJustFinished(true);
    if (isTest) return;
    saveDay("celebrity", date, "", next);
    // Opening the page and asking for the answer at once doesn't count towards the streak.
    if (
      next.status !== "playing" &&
      (next.attempts.length || next.status === "solved")
    )
      recordFinish("celebrity", date);
  }

  async function send(move: Pick<GuessRequest, "action" | "guess">) {
    if (busy) return;
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const result = await request<GuessResult>("/api/celebrity/guess", {
        seed,
        shown,
        ...move,
      });
      const attempts =
        move.action === "giveUp" || result.correct
          ? game.attempts
          : [...game.attempts, { guess: move.guess ?? null, hint: shown }];
      update({
        hints:
          !result.correct && result.nextHint
            ? [...game.hints, result.nextHint]
            : game.hints,
        attempts,
        status: result.correct
          ? "solved"
          : result.answer
            ? "missed"
            : "playing",
        answer: result.answer,
      });
      if (move.action === "guess" && !result.correct && result.nextHint)
        setFeedback(text.wrongGuess(move.guess!));
      setInput("");
    } catch {
      setError(text.sendError);
    }
    setBusy(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const guess = input.trim();
    if (!guess) return;
    if (game.attempts.some((a) => a.guess && sameName(a.guess, guess))) {
      setError(text.already(guess));
      return;
    }
    send({ action: "guess", guess });
    inputBox.current?.focus();
  }

  if (game.status !== "playing" && game.answer)
    return (
      <div className="flex flex-col gap-6">
        <Reveal
          date={date}
          game={game}
          animate={justFinished}
          streak={isTest ? 0 : currentStreak("celebrity", date)}
        />
        <Link
          href="/"
          className="self-center text-cinnabar underline-offset-4 hover:underline"
        >
          {strings.backHome}
        </Link>
      </div>
    );

  const wrongGuesses = game.attempts.filter((a) => a.guess);

  return (
    <div className="flex flex-col gap-5">
      <ol className="flex flex-col gap-2" aria-live="polite">
        {Array.from({ length: HINTS }, (_, i) => {
          const hint = game.hints[i];
          const newest = i === shown - 1;
          return (
            <li
              key={i}
              className={`flex gap-3 rounded-sm border px-4 py-3 ${
                hint
                  ? `border-line bg-paper-light ${newest && i > 0 ? "anim-rise" : ""}`
                  : "border-dashed border-line text-ink-soft/60"
              }`}
            >
              <span
                className={`shrink-0 text-sm leading-7 ${hint ? "text-cinnabar" : ""}`}
              >
                {text.hintLabel(i + 1)}
              </span>
              <span className="text-lg leading-7">{hint ?? "？"}</span>
            </li>
          );
        })}
      </ol>

      <form onSubmit={submit} className="flex flex-col gap-2">
        {shown === HINTS && (
          <p className="text-sm text-cinnabar">{text.lastChance}</p>
        )}
        <div className="flex gap-2">
          <input
            ref={inputBox}
            autoFocus
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setError("");
              setFeedback("");
            }}
            onKeyDown={(e) => {
              // Enter that only confirms a pinyin choice must not submit.
              if (
                e.key === "Enter" &&
                (e.nativeEvent.isComposing || e.keyCode === 229)
              )
                e.preventDefault();
            }}
            maxLength={60}
            aria-label={text.inputLabel}
            placeholder={text.inputLabel}
            aria-invalid={!!error}
            aria-describedby="celebrity-error"
            autoComplete="off"
            enterKeyHint="send"
            className="min-w-0 flex-1 rounded-sm border border-line bg-paper-light px-4 py-2.5 text-lg"
          />
          <button type="submit" disabled={busy} className={primary}>
            {text.submit}
          </button>
        </div>
        {confirming ? (
          <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm">
            <p>{text.confirmGiveUp}</p>
            <div className="flex gap-5">
              <button
                type="button"
                className={link}
                onClick={() => setConfirming(false)}
              >
                {text.keepPlaying}
              </button>
              <button
                type="button"
                disabled={busy}
                className={`${link} text-cinnabar`}
                onClick={() => send({ action: "giveUp" })}
              >
                {text.showAnswer}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-4 text-sm">
            <p id="celebrity-error" role="alert" className="py-1 text-cinnabar">
              {error || feedback}
            </p>
            <div className="flex shrink-0 gap-5">
              {shown < HINTS && (
                <button
                  type="button"
                  disabled={busy}
                  className={link}
                  onClick={() => send({ action: "skip" })}
                >
                  {text.skip}
                </button>
              )}
              <button
                type="button"
                className={link}
                onClick={() => setConfirming(true)}
              >
                {text.giveUp}
              </button>
            </div>
          </div>
        )}
      </form>

      {wrongGuesses.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm tracking-widest text-ink-soft">
            {text.guesses}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {wrongGuesses.map((a, i) => (
              <li
                key={i}
                className="rounded-sm border border-line px-3 py-1 text-ink-soft line-through decoration-cinnabar"
              >
                {a.guess}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
