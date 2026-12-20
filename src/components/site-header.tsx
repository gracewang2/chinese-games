import Link from "next/link";
import { TodayDate } from "@/components/today-date";
import { strings } from "@/lib/strings";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-5 py-4">
        <Link
          href="/"
          className="text-xl font-semibold tracking-widest whitespace-nowrap"
        >
          {strings.siteName}
        </Link>
        <TodayDate />
      </div>
    </header>
  );
}
