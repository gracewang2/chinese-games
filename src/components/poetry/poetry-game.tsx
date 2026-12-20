"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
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
import { strings } from "@/lib/strings";
import { FullPoem } from "./full-poem";
import { Results } from "./results";
import { GuessRow, Legend } from "./tiles";

const text = strings.poetry;
const primary =
  "rounded-sm bg-cinnabar px-6 py-3 text-lg text-paper-light disabled:opacity-50";

async function request<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(
    url,
    body ? { method: "POST", body: JSON.stringify(body) } : undefined,
  );
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}

/** Loads a set, then hands over to Game. A new key starts a new game. */
export function PoetryGame({ level }: { level: Level }) {
  const test = useSearchParams().get("test");
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const key = `${level}:${test}:${attempt}`;
  const [loaded, setLoaded] = useState<{ key: string; set?: DailySet }>();

  useEffect(() => {
    let stale = false;
    const query = new URLSearchParams({ level, ...(test && { test }) });
    request<DailySet>(`/api/poetry/daily?${query}`).then(
      (set) => !stale && setLoaded({ key, set }),
      () => !stale && setLoaded({ key }),
    );
    return () => {
      stale = true;
    };
  }, [key, level, test]);

  return (
    <div className="flex flex-col gap-6">
      {test && (
        <p className="flex items-center justify-between gap-4 rounded-sm border border-dashed border-line px-4 py-2 text-sm text-ink-soft">
          {text.testMode}
          <button
            type="button"
            className="text-cinnabar underline underline-offset-4"
            onClick={() =>
              router.replace(
                `/poetry/${level}?test=${Math.random().toString(36).slice(2, 8)}`,
              )
            }
          >
            {text.newTestSet}
          </button>
        </p>
      )}
      {loaded?.key !== key ? (
        <p className="text-ink-soft">{text.loading}</p>
      ) : loaded.set ? (
        <Game key={key} level={level} set={loaded.set} isTest={!!test} />
      ) : (
        <div role="alert" className="flex flex-col items-center gap-4">
          <p>{text.loadError}</p>
          <button
            type="button"
            className={primary}
            onClick={() => setAttempt(attempt + 1)}
          >
            {text.retry}
          </button>
        </div>
      )}
    </div>
  );
}

function startingAnswers(set: DailySet, level: Level, isTest: boolean) {
  const saved = isTest ? null : loadProgress(set.date, level);
  // Ignore saved answers if they belong to a different set of questions.
  if (
    saved?.length === set.questions.length &&
    saved.every((a, i) => a.id === set.questions[i].id)
  )
    return saved;
  return set.questions.map(
    ({ id }): Answer => ({ id, guesses: [], status: "playing" }),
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
