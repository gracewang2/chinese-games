import type { Metadata } from "next";
import { LevelList } from "@/components/poetry/level-list";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.poetry.name };

export default function PoetryPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-5 py-10 sm:py-16">
      <div className="flex flex-col items-center gap-4 text-center">
        <h1 className="text-4xl font-semibold tracking-[0.2em] indent-[0.2em]">
          {strings.poetry.name}
        </h1>
        <p className="text-ink-soft">{strings.poetry.intro}</p>
      </div>
      <LevelList />
    </main>
  );
}
