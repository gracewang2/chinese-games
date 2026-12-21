import { ShareButton } from "@/components/share-button";
import type { Step } from "@/lib/chengyu/types";
import { strings } from "@/lib/strings";
import { Example } from "./example";
import { Origin } from "./origin";

const text = { ...strings.common, ...strings.chengyu };

export function Results({
  date,
  steps,
  options,
  won,
  streak,
}: {
  date: string;
  steps: Step[];
  options: Step[];
  won: boolean;
  streak: number;
}) {
  const score = steps.filter((s) => s.by === "player").length;
  const hints = steps.filter((s) => s.by === "hint").length;
  const shareText = [
    `${strings.siteName} · ${text.name} ${date}`,
    text.shareStart(steps[0].word),
    `${text.shareScore(score)}，${text.hintsUsed(hints)}${won ? " 🏆" : ""}`,
    `${window.location.origin}/chengyu`,
  ].join("\n");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <h2 className="text-xl font-semibold tracking-widest">
          {won ? text.won : text.resultTitle}
        </h2>
        <p className="text-5xl font-semibold">
          {score}
          <span className="text-2xl text-ink-soft"> {text.resultUnit}</span>
        </p>
        <p className="text-ink-soft">{text.hintsUsed(hints)}</p>
        {streak > 0 && <p className="text-ink-soft">{text.streak(streak)}</p>}
        <ShareButton shareText={shareText} />
      </div>
      {options.length > 0 && (
        <section className="rounded-sm border border-line bg-paper-light p-5">
          <h2 className="mb-3 text-ink-soft">
            {text.couldHave}（{steps.at(-1)!.word}）
          </h2>
          <ul className="flex flex-col gap-3">
            {options.map((o) => (
              <li key={o.word}>
                <p className="text-lg">{o.word}</p>
                <p className="text-sm text-ink-soft">{o.meaning}</p>
                {o.example && <Example step={o} />}
                {o.story && (
                  <div className="mt-1 text-sm">
                    <Origin step={o} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
