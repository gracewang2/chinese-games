"use client";

import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { DailyLoader } from "@/components/daily-loader";
import {
  type DailyStart,
  type Descriptions,
  type GiveUpResult,
  HINTS,
  type PlayRequest,
  type PlayResult,
  type Step,
} from "@/lib/chengyu/types";
import { request } from "@/lib/request";
import { currentStreak, read, recordFinish, saveDay } from "@/lib/storage";
import { strings } from "@/lib/strings";
import { Chat } from "./chat";
import { Results } from "./results";

const text = { ...strings.common, ...strings.chengyu };
const primary =
  "rounded-sm bg-cinnabar px-5 py-2.5 text-lg text-paper-light disabled:opacity-50";
const link =
  "py-1 text-ink-soft underline underline-offset-4 disabled:opacity-50";
/** The site "thinks" this long (in ms, chosen at random) before it answers. */
const THINK = [900, 1800];
/** Resolves after a random pause, as if the site were thinking. */
const thinkingPause = () =>
  new Promise((done) =>
    setTimeout(done, THINK[0] + Math.random() * (THINK[1] - THINK[0])),
  );

type Saved = {
  steps: Step[];
  status: "playing" | "gaveUp" | "won";
  /** What the player could have answered, shown after giving up. */
  options: Step[];
};

export function ChengyuGame() {
  return (
    <DailyLoader<DailyStart>
      api="/api/chengyu/daily"
      path="/chengyu"
      newGame={text.newTestGame}
    >
      {(daily, isTest) => <Game daily={daily} isTest={isTest} />}
    </DailyLoader>
  );
}

function Game({ daily, isTest }: { daily: DailyStart; isTest: boolean }) {
  const { date, seed, start } = daily;
  const [game, setGame] = useState<Saved>(() => {
    const saved = isTest ? null : read<Saved>(`chengyu:${date}`);
    // Ignore a saved game that began from a different 成语.
    return saved?.steps?.[0]?.word === start.word
      ? saved
      : { steps: [start], status: "playing", options: [] };
  });
  // Meanings get improved over time, so a saved game asks for the latest ones.
  const [loaded] = useState(game);
  useEffect(() => {
    const words = [...loaded.steps, ...loaded.options].map((s) => s.word);
    if (!words.length) return;
    const latest = (s: Step): Step => {
      const now = descriptions[s.word];
      return now
        ? {
            ...s,
            pinyin: now.pinyin,
            meaning: now.meaning,
            example: now.example,
            source: now.source,
            story: now.story,
          }
        : s;
    };
    let descriptions: Descriptions = {};
    let live = true;
    request<Descriptions>("/api/chengyu/meanings", { words })
      .then((result) => {
        descriptions = result;
        if (live)
          setGame((g) => ({
            ...g,
            steps: g.steps.map(latest),
            options: g.options.map(latest),
          }));
      })
      // The saved wording is still fine to show.
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [loaded]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  /** The player's 成语, shown while the site is still "thinking" of a reply. */
  const [pending, setPending] = useState<Step | null>(null);
  const inputBox = useRef<HTMLInputElement>(null);

  const { steps } = game;
  const playing = game.status === "playing";
  const shown = pending ? [...steps, pending] : steps;

  // While playing, the box opens at the newest message, like a chat, and the
  // page scrolls past the heading so the box fills the screen. Once the game is
  // over, the results are at the top of the page and the box starts at the
  // beginning of the conversation.
  const box = useRef<HTMLDivElement>(null);
  const messages = useRef<HTMLDivElement>(null);
  const scrolled = useRef(false);
  useEffect(() => {
    const first = !scrolled.current;
    scrolled.current = true;
    const list = messages.current;
    if (!playing) {
      list?.scrollTo({ top: 0, behavior: "instant" });
      window.scrollTo({ top: 0, behavior: first ? "instant" : "smooth" });
      return;
    }
    if (first)
      box.current?.scrollIntoView({ block: "center", behavior: "instant" });
    list?.scrollTo({
      top: list.scrollHeight,
      behavior: first ? "instant" : "smooth",
    });
  }, [shown.length, playing, busy]);

  const chatBox = (children: ReactNode, footer?: ReactNode) => (
    <div
      ref={box}
      className="flex h-[calc(100dvh-1.5rem)] min-h-[24rem] flex-col overflow-hidden rounded-lg border border-line bg-paper"
    >
      <div
        ref={messages}
        aria-live="polite"
        // Scrolling past the newest message never moves the page, so the input
        // bar stays put. At the very top, scrolling up carries on to the page
        // and brings the heading back.
        onScroll={(e) => {
          const el = e.currentTarget;
          el.style.overscrollBehaviorY = el.scrollTop <= 0 ? "auto" : "contain";
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-4 pb-5 sm:px-5"
      >
        {children}
      </div>
      {footer}
    </div>
  );

  if (!playing)
    return (
      <div className="flex flex-col gap-6">
        <Results
          date={date}
          steps={steps}
          options={game.options}
          won={game.status === "won"}
          streak={isTest ? 0 : currentStreak("chengyu", date)}
        />
        <section className="flex flex-col gap-2">
          <h2 className="text-sm tracking-widest text-ink-soft">
            {text.history}
          </h2>
          {chatBox(<Chat steps={steps} />)}
        </section>
        <Link
          href="/"
          className="self-center text-cinnabar underline-offset-4 hover:underline"
        >
          {strings.backHome}
        </Link>
      </div>
    );

  const current = steps.at(-1)!;
  const last = [...current.word].at(-1)!;
  const score = steps.filter((s) => s.by === "player").length;
  const hintsLeft = HINTS - steps.filter((s) => s.by === "hint").length;

  function update(next: Saved) {
    setGame(next);
    save(next);
  }
  function save(next: Saved) {
    if (isTest) return;
    saveDay("chengyu", date, "", next);
    // Opening the page and giving up at once doesn't count towards the streak.
    if (next.status !== "playing" && next.steps.length > 1)
      recordFinish("chengyu", date);
  }

  async function send<T>(
    move: Pick<PlayRequest, "action" | "word">,
    onResult: (result: T) => void | Promise<void>,
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const chain = steps.map((s) => s.word);
      const result = await request<T>("/api/chengyu/play", {
        seed,
        chain,
        ...move,
      });
      await onResult(result);
    } catch {
      setError(text.sendError);
    }
    setBusy(false);
  }

  const takeTurn = (move: Pick<PlayRequest, "action" | "word">) => {
    // The pause starts with the request, so a slow connection doesn't add to it.
    const pause = thinkingPause();
    return send<PlayResult>(move, async (result) => {
      if (!result.ok) {
        setError(
          result.reason === "unknown"
            ? text.unknown(result.word)
            : result.reason === "used"
              ? text.used(result.word)
              : text.wrongSound(result.word, current.sound),
        );
        return;
      }
      const { played, reply } = result;
      const next: Saved = {
        steps: [...steps, played, ...(reply ? [reply] : [])],
        status: reply ? "playing" : "won",
        options: [],
      };
      // Saved at once, so leaving during the pause loses nothing.
      save(next);
      setInput("");
      // Show the player's 成语 now and the reply after a short, human-like pause.
      setPending(played);
      await pause;
      setPending(null);
      setGame(next);
    });
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    const word = input.trim();
    if (word) takeTurn({ action: "play", word });
    inputBox.current?.focus();
  }

  const giveUp = () =>
    send<GiveUpResult>({ action: "giveUp" }, ({ options }) =>
      update({ steps, status: "gaveUp", options }),
    );

  return chatBox(
    <Chat steps={shown} thinking={busy} />,
    <form
      onSubmit={submit}
      className="flex shrink-0 flex-col gap-2 border-t border-line bg-paper-light px-3 pt-3 pb-2 sm:px-5"
    >
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <p>{pending ? text.thinking : text.prompt(last, current.sound)}</p>
        <p className="shrink-0 text-ink-soft">{text.score(score)}</p>
      </div>
      <div className="flex gap-2">
        <input
          ref={inputBox}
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
          maxLength={40}
          aria-label={text.inputLabel}
          placeholder={text.inputLabel}
          aria-invalid={!!error}
          aria-describedby="chengyu-error"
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
              onClick={giveUp}
            >
              {text.endGame}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-start justify-between gap-4 text-sm">
          <p id="chengyu-error" role="alert" className="py-1 text-cinnabar">
            {error}
          </p>
          <div className="flex shrink-0 gap-5">
            <button
              type="button"
              disabled={busy || hintsLeft === 0}
              className={link}
              onClick={() => takeTurn({ action: "hint" })}
            >
              {text.hint(hintsLeft)}
            </button>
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
    </form>,
  );
}
