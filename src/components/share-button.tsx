"use client";

import { useEffect, useState } from "react";
import { strings } from "@/lib/strings";

const text = strings.common;

export function ShareButton({ shareText }: { shareText: string }) {
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");

  // Goes back to "copy" after a moment, so it's clear it can be used again.
  useEffect(() => {
    if (copy !== "done") return;
    const timer = setTimeout(() => setCopy("idle"), 2000);
    return () => clearTimeout(timer);
  }, [copy]);

  async function share() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopy("done");
    } catch {
      setCopy("failed");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={share}
        className="rounded-sm bg-cinnabar px-8 py-3 text-lg text-paper-light"
      >
        {copy === "done" ? text.copied : text.share}
      </button>
      {copy === "failed" && (
        <div role="alert" className="text-sm">
          <p>{text.copyError}</p>
          <pre className="mt-2 font-serif whitespace-pre-wrap select-all">
            {shareText}
          </pre>
        </div>
      )}
    </>
  );
}
