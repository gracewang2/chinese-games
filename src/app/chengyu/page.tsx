import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChengyuGame } from "@/components/chengyu/chengyu-game";
import { strings } from "@/lib/strings";
import { TEST_MODE } from "@/lib/test-mode";

const text = strings.chengyu;

export const metadata: Metadata = { title: text.name };

export default function ChengyuPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-3 pt-5 pb-4 sm:gap-5 sm:px-5 sm:pt-8 sm:pb-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-[0.2em] indent-[0.2em]">
          {text.name}
        </h1>
        <p className="text-sm text-ink-soft">{text.intro}</p>
      </div>
      <Suspense
        fallback={<p className="text-ink-soft">{strings.common.loading}</p>}
      >
        <ChengyuGame />
      </Suspense>
      {TEST_MODE && (
        <Link
          href="/chengyu?test=1"
          className="self-center text-sm text-cinnabar underline underline-offset-4"
        >
          {text.startTest}
        </Link>
      )}
    </main>
  );
}
