import type { Step } from "@/lib/chengyu/types";
import { strings } from "@/lib/strings";

const text = strings.chengyu;

/** A sentence using the 成语, set apart as a quote, with the 成语 itself picked out. */
export function Example({ step }: { step: Step }) {
  const [before, ...after] = step.example!.split(step.word);
  return (
    <blockquote
      aria-label={text.example}
      className="mt-2 border-l-2 border-line pl-3 text-sm leading-relaxed text-ink-soft"
    >
      {before}
      <span className="text-cinnabar">{step.word}</span>
      {after.join(step.word)}
    </blockquote>
  );
}
