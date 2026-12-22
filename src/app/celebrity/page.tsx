import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CelebrityGame } from "@/components/celebrity/celebrity-game";
import { strings } from "@/lib/strings";
import { TEST_MODE } from "@/lib/test-mode";

const text = strings.celebrity;

export const metadata: Metadata = { title: text.name };

export default function CelebrityPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 py-8 sm:py-12">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-[0.2em] indent-[0.2em]">
          {text.name}
        </h1>
        <p className="text-sm whitespace-pre-line text-ink-soft">
          {text.intro}
        </p>
      </div>
      <Suspense
        fallback={<p className="text-ink-soft">{strings.common.loading}</p>}
      >
        <CelebrityGame />
      </Suspense>
      {TEST_MODE && (
        <Link
          href="/celebrity?test=1"
          className="self-center text-sm text-cinnabar underline underline-offset-4"
        >
          {text.startTest}
        </Link>
      )}
    </main>
  );
}
