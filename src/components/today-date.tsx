"use client";

import { useSyncExternalStore } from "react";
import { formatPuzzleDate } from "@/lib/daily";

// Check regularly so an open tab moves to the new day at midnight.
function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 10_000);
  return () => clearInterval(timer);
}

const getDate = () => formatPuzzleDate(new Date());
// Pages are prerendered, so the date is only known in the browser.
const getServerDate = () => "";

export function TodayDate() {
  const date = useSyncExternalStore(subscribe, getDate, getServerDate);
  return <span className="text-sm text-ink-soft">{date}</span>;
}
