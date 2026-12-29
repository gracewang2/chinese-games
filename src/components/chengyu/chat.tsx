import type { Step } from "@/lib/chengyu/types";
import { strings } from "@/lib/strings";
import { Example } from "./example";
import { Origin } from "./origin";

const text = strings.chengyu;

/** The whole chain as a chat: the site on the left, the player (and hints) on the right. */
export function Chat({
  steps,
  thinking,
}: {
  steps: Step[];
  thinking?: boolean;
}) {
  return (
    <ol aria-label={text.history} className="flex flex-col gap-4">
      {steps.map((step) => (
        <Message key={step.word} step={step} />
      ))}
      {thinking && (
        <li className="flex justify-start" aria-label={text.thinking}>
          <span className="animate-pulse rounded-lg rounded-tl-sm border border-line bg-paper-light px-4 py-2 text-xl tracking-widest text-ink-soft">
            …
          </span>
        </li>
      )}
    </ol>
  );
}

function Message({ step }: { step: Step }) {
  const mine = step.by === "player" || step.by === "hint";
  const chars = [...step.word];
  return (
    <li className={`flex flex-col gap-1 ${mine ? "items-end" : "items-start"}`}>
      <span className="px-1 text-xs text-ink-soft">{text.who[step.by]}</span>
      <div
        className={`max-w-[88%] rounded-lg border px-4 py-3 ${
          mine
            ? "rounded-tr-sm border-cinnabar/25 bg-cinnabar/[0.07]"
            : "rounded-tl-sm border-line bg-paper-light"
        }`}
      >
        <p className="text-xl tracking-widest">
          {chars.slice(0, -1).join("")}
          <span className="text-cinnabar">{chars.at(-1)}</span>
        </p>
        {step.by === "site" && step.pinyin && (
          <p lang="zh-Latn" className="text-sm text-ink-soft">
            {step.pinyin}
          </p>
        )}
        {step.meaning && (
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            {step.meaning}
          </p>
        )}
        {step.example && <Example step={step} />}
        {step.story && (
          <div className="mt-2 border-t border-line pt-2 text-sm">
            <p className="mb-1 text-xs tracking-widest text-cinnabar">
              {text.story}
            </p>
            <Origin step={step} />
          </div>
        )}
      </div>
    </li>
  );
}
