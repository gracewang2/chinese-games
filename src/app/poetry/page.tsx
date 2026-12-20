import type { Metadata } from "next";
import Link from "next/link";
import { strings } from "@/lib/strings";

export const metadata: Metadata = { title: strings.poetry.name };

export default function PoetryPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-5 py-12 text-center">
      <h1 className="text-4xl font-semibold tracking-[0.2em] indent-[0.2em]">
        {strings.poetry.name}
      </h1>
      <p className="text-lg text-ink-soft">{strings.poetry.placeholder}</p>
      <Link
        href="/"
        className="text-cinnabar underline-offset-4 hover:underline"
      >
        {strings.backHome}
      </Link>
    </main>
  );
}
