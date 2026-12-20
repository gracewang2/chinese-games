"use client";

import { useEffect, useRef } from "react";
import type { Reveal } from "@/lib/poetry/types";

/** The whole poem with the answer highlighted and scrolled into view. */
export function FullPoem({
  reveal: { answer, poem },
  before,
}: {
  reveal: Reveal;
  before: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!box.current || !target.current) return;
    box.current.scrollTop =
      target.current.offsetTop - box.current.clientHeight / 2;
  }, []);

  // `before` picks the right place when a line appears more than once.
  const full = poem.lines.join("\n");
  const flat = poem.lines.join("");
  const flatStart = Math.max(flat.indexOf(before + answer), 0) + before.length;
  let start = 0;
  for (let seen = 0; start < full.length; start++) {
    if (full[start] === "\n") continue;
    if (seen === flatStart) break;
    seen++;
  }

  return (
    <section className="rounded-sm border border-line bg-paper-light py-5 text-center">
      <h2 className="px-4 text-xl font-semibold">{poem.title}</h2>
      <p className="mt-1 mb-3 text-ink-soft">
        {poem.dynasty} · {poem.author}
      </p>
      <div
        ref={box}
        tabIndex={0}
        className="relative max-h-72 overflow-y-auto px-4 text-lg leading-loose whitespace-pre-line"
      >
        {full.slice(0, start)}
        <mark ref={target} className="bg-transparent font-semibold text-cinnabar">
          {full.slice(start, start + answer.length)}
        </mark>
        {full.slice(start + answer.length)}
      </div>
    </section>
  );
}
