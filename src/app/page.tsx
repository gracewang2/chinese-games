import { GameCard } from "@/components/game-card";
import { strings } from "@/lib/strings";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 py-12 sm:py-20">
      <div className="flex flex-col items-center gap-6 text-center">
        <h1 className="text-5xl font-semibold tracking-[0.2em] indent-[0.2em] sm:text-6xl">
          {strings.siteName}
        </h1>
        <div className="h-0.5 w-16 bg-cinnabar" />
        <p className="text-lg text-ink-soft">{strings.tagline}</p>
      </div>

      <section className="mt-14 flex flex-col gap-4 sm:mt-20">
        <h2 className="text-lg tracking-widest">{strings.todaysGames}</h2>
        <GameCard
          href="/poetry"
          seal={strings.poetry.seal}
          name={strings.poetry.name}
          description={strings.poetry.description}
          status={strings.poetry.play}
        />
        <GameCard
          href="/chengyu"
          seal={strings.chengyu.seal}
          name={strings.chengyu.name}
          description={strings.chengyu.description}
          status={strings.chengyu.play}
        />
        <GameCard
          href="/celebrity"
          seal={strings.celebrity.seal}
          name={strings.celebrity.name}
          description={strings.celebrity.description}
          status={strings.celebrity.play}
        />
      </section>
    </main>
  );
}
