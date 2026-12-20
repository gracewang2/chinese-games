import type { Mark } from "@/lib/poetry/types";
import { strings } from "@/lib/strings";

const colors: Record<Mark, string> = {
  correct: "bg-correct text-paper-light",
  present: "bg-present text-paper-light",
  absent: "bg-absent text-paper-light",
};
const legend = strings.poetry.legend;
const tile = "flex items-center justify-center rounded-sm";

/** One guess, one tile per character. */
export function GuessRow({ guess, marks }: { guess: string; marks: Mark[] }) {
  return (
    <div className="flex justify-center gap-1.5">
      {[...guess].map((char, i) => (
        <span
          key={i}
          role="img"
          aria-label={`${char}，${legend[marks[i]]}`}
          className={`${tile} size-8 text-lg min-[400px]:size-9 min-[400px]:text-xl sm:size-11 sm:text-2xl ${colors[marks[i]]}`}
        >
          {char}
        </span>
      ))}
    </div>
  );
}

export function Legend() {
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-ink-soft">
      {(Object.keys(legend) as Mark[]).map((mark) => (
        <li key={mark} className="flex items-center gap-1.5">
          <span aria-hidden className={`size-3.5 rounded-sm ${colors[mark]}`} />
          {legend[mark]}
        </li>
      ))}
    </ul>
  );
}
