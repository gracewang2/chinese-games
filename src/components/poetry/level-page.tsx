import type { Metadata } from "next";
import { Suspense } from "react";
import type { Level } from "@/lib/poetry/types";
import { strings } from "@/lib/strings";
import { PoetryGame } from "./poetry-game";

export const levelMetadata = (level: Level): Metadata => ({
  title: `${strings.poetry.name} · ${strings.poetry.levels[level].name}`,
});

export function LevelPage({ level }: { level: Level }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 py-6 sm:py-10">
      <Suspense
        fallback={<p className="text-ink-soft">{strings.common.loading}</p>}
      >
        <PoetryGame level={level} />
      </Suspense>
    </main>
  );
}
