"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { DailyLoader } from "@/components/daily-loader";
import {
  type Answer,
  currentStreak,
  loadProgress,
  recordFinish,
  saveProgress,
} from "@/lib/poetry/progress";
import { onlyHan } from "@/lib/poetry/rules";
import {
  type DailySet,
  type GuessResult,
  type Level,
  MAX_GUESSES,
  type Reveal,
} from "@/lib/poetry/types";
import { request } from "@/lib/request";
import { strings } from "@/lib/strings";
import { FullPoem } from "./full-poem";
import { Results } from "./results";
import { GuessRow, Legend } from "./tiles";

const text = { ...strings.common, ...strings.poetry };
const primary =
  "rounded-sm bg-cinnabar px-6 py-3 text-lg text-paper-light disabled:opacity-50";

export function PoetryGame({ level }: { level: Level }) {
  return (
    <DailyLoader<DailySet>
      api={`/api/poetry/daily?level=${level}`}
      path={`/poetry/${level}`}
      newGame={text.newTestSet}
    >
      {(set, isTest) => <Game level={level} set={set} isTest={isTest} />}
    </DailyLoader>
  );
}

function startingAnswers(set: DailySet, level: Level, isTest: boolean) {
  const saved = isTest ? null : loadProgress(set.date, level);
  // A finished day stays finished, even if the poem data changed since.
  if (
    saved?.length === set.questions.length &&
    saved.every((a) => a.status !== "playing")
  )
    return saved;
  // Otherwise keep the answers to questions that are still in today's set.
  const byId = new Map(saved?.map((a) => [a.id, a]));
  return set.questions.map(
    ({ id }): Answer => byId.get(id) ?? { id, guesses: [], status: "playing" },
  );
}

function Game({
  level,
  set,
  isTest,
}: {
  level: Level;
  set: DailySet;
  isTest: boolean;
}) {
  const [answers, setAnswers] = useState(() =>
    startingAnswers(set, level, isTest),
  );
  // Starts at the first unfinished question; past the end shows the results.
  const [index, setIndex] = useState(() => {
    const first = answers.findIndex((a) => a.status === "playing");
    return first === -1 ? answers.length : first;
  });
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const nextButton = useRef<HTMLButtonElement>(null);

  const question = set.questions[index];
  const answer = answers[index];
  const finished = answer && answer.status !== "playing";

  // Lets Enter move on once a question is finished.
  useEffect(() => {
    if (finished) nextButton.current?.focus({ preventScroll: true });
  }, [finished]);

  if (!question)
    return (
      <Results
        level={level}
        date={set.date}
        answers={answers}
        streak={isTest ? 0 : currentStreak(set.date)}
      />
    );

  function update(changed: Answer) {
    const next = answers.map((a, i) => (i === index ? changed : a));
    setAnswers(next);
    if (isTest) return;
    saveProgress(set.date, level, next);
    if (next.every((a) => a.status !== "playing")) recordFinish(set.date);
  }

  async function send(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch {
      setError(text.sendError);
    }
    setBusy(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const guess = onlyHan(input);
    const length = [...guess].length;
    if (length !== question.length) {
      setError(text.wrongLength(question.length, length));
      return;
    }
    send(async () => {
      const isLast = answer.guesses.length + 1 === MAX_GUESSES;
      const { reveal, ...row } = await request<GuessResult>(
        "/api/poetry/guess",
        { id: question.id, guess, isLast },
      );
      const solved = row.marks.every((m) => m === "correct");
      update({
        ...answer,
        guesses: [...answer.guesses, row],
        status: solved ? "solved" : isLast ? "missed" : "playing",
        reveal,
      });
      setInput("");
    });
  }

  const giveUp = () =>
    send(async () => {
      const reveal = await request<Reveal>("/api/poetry/reveal", {
        id: question.id,
      });
      update({ ...answer, status: "missed", reveal });
      setInput("");
    });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between text-ink-soft">
        <h1>
          {text.levels[level].name} · {text.question(index + 1)}
        </h1>
        {!finished && (
          <span>{text.guessesLeft(MAX_GUESSES - answer.guesses.length)}</span>
        )}
      </div>

      <div className="flex min-h-28 flex-col items-center justify-center gap-3 text-center">
        <p className="text-2xl leading-relaxed sm:text-3xl sm:leading-relaxed">
          {question.before}
          <span
            className={`inline-block border-b-2 border-cinnabar text-center text-cinnabar ${finished ? "" : "select-none"}`}
            style={{ minWidth: `${question.length}em` }}
          >
            {answer.reveal?.answer ?? "\u00a0"}
          </span>
          {question.after}
        </p>
        {question.clue && !finished && (
          <p className="text-ink-soft">{question.clue}</p>
        )}
      </div>

      <div aria-live="polite" className="flex flex-col gap-1.5">
        {answer.guesses.map((g, i) => (
          <GuessRow key={i} {...g} />
        ))}
        {finished && (
          <p className="mt-3 text-center text-lg">
            {answer.status === "solved"
              ? text.solved
              : `${text.missed}：${answer.reveal?.answer}`}
          </p>
        )}
      </div>

      {finished ? (
        <>
          <button
            ref={nextButton}
            type="button"
            className={primary}
            onClick={() => {
              setError("");
              setIndex(index + 1);
            }}
          >
            {index + 1 === answers.length ? text.seeResults : text.next}
          </button>
          {answer.reveal && (
            <FullPoem
              key={question.id}
              reveal={answer.reveal}
              before={question.before}
            />
          )}
        </>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="flex gap-2">
            <input
              key={question.id}
              autoFocus
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => {
                // Enter that only confirms a pinyin choice must not submit.
                if (
                  e.key === "Enter" &&
                  (e.nativeEvent.isComposing || e.keyCode === 229)
                )
                  e.preventDefault();
              }}
              aria-label={text.inputLabel(question.length)}
              placeholder={text.inputLabel(question.length)}
              aria-invalid={!!error}
              aria-describedby="guess-error"
              autoComplete="off"
              enterKeyHint="done"
              className="min-w-0 flex-1 rounded-sm border border-line bg-paper-light px-4 py-3 text-center text-xl"
            />
            <button type="submit" disabled={busy} className={primary}>
              {text.submit}
            </button>
          </div>
          <p
            id="guess-error"
            role="alert"
            className="min-h-6 text-center text-cinnabar"
          >
            {error}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={giveUp}
            className="self-center py-1 text-ink-soft underline underline-offset-4"
          >
            {text.giveUp}
          </button>
          <Legend />
        </form>
      )}
    </div>
  );
}
