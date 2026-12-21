import type { Step } from "@/lib/chengyu/types";

/** The story behind a 成语 and the book that tells it. */
export function Origin({ step }: { step: Step }) {
  return (
    <div className="flex flex-col gap-1 text-left leading-relaxed">
      <p>{step.story}</p>
      {step.source && <p className="text-sm text-ink-soft">—— {step.source}</p>}
    </div>
  );
}
