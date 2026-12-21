"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, type ReactNode, useEffect, useState } from "react";
import { request } from "@/lib/request";
import { strings } from "@/lib/strings";

const text = strings.common;

/**
 * Loads today's game from `api` and renders it. In test mode (?test=…) it shows
 * a banner with a button for a fresh game. A new key starts a new game.
 */
export function DailyLoader<T>({
  api,
  path,
  newGame,
  className = "",
  children,
}: {
  api: string;
  path: string;
  newGame: string;
  /** Extra classes for the wrapper, such as "min-h-0 flex-1" to fill a column. */
  className?: string;
  children: (data: T, isTest: boolean) => ReactNode;
}) {
  const test = useSearchParams().get("test");
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const url = test
    ? `${api}${api.includes("?") ? "&" : "?"}test=${encodeURIComponent(test)}`
    : api;
  const key = `${url}#${attempt}`;
  const [loaded, setLoaded] = useState<{ key: string; data?: T }>();

  useEffect(() => {
    let stale = false;
    request<T>(url).then(
      (data) => !stale && setLoaded({ key, data }),
      () => !stale && setLoaded({ key }),
    );
    return () => {
      stale = true;
    };
  }, [key, url]);

  return (
    <div className={`flex flex-col gap-6 ${className}`}>
      {test && (
        <p className="flex items-center justify-between gap-4 rounded-sm border border-dashed border-line px-4 py-2 text-sm text-ink-soft">
          {text.testMode}
          <button
            type="button"
            className="text-cinnabar underline underline-offset-4"
            onClick={() =>
              router.replace(
                `${path}?test=${Math.random().toString(36).slice(2, 8)}`,
              )
            }
          >
            {newGame}
          </button>
        </p>
      )}
      {loaded?.key !== key ? (
        <p className="text-ink-soft">{text.loading}</p>
      ) : loaded.data ? (
        <Fragment key={key}>{children(loaded.data, !!test)}</Fragment>
      ) : (
        <div role="alert" className="flex flex-col items-center gap-4">
          <p>{text.loadError}</p>
          <button
            type="button"
            className="rounded-sm bg-cinnabar px-6 py-3 text-lg text-paper-light"
            onClick={() => setAttempt(attempt + 1)}
          >
            {text.retry}
          </button>
        </div>
      )}
    </div>
  );
}
