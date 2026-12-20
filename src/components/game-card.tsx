import Link from "next/link";

type GameCardProps = {
  href: string;
  seal: string;
  name: string;
  description: string;
  status: string;
};

export function GameCard({
  href,
  seal,
  name,
  description,
  status,
}: GameCardProps) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 rounded-sm border border-line bg-paper-light p-5 transition-colors hover:border-cinnabar sm:gap-5 sm:p-6"
    >
      <span
        aria-hidden
        className="flex size-14 shrink-0 items-center justify-center rounded-sm bg-cinnabar text-3xl text-paper-light"
      >
        {seal}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-xl font-semibold tracking-wider">{name}</span>
        <span className="text-ink-soft">{description}</span>
      </span>
      <span className="text-sm whitespace-nowrap text-cinnabar">{status}</span>
    </Link>
  );
}
