// Progress and streaks live in the player's browser.
// Saving can fail (private browsing, full storage); the games still work without it.
export function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

/** Saves under "<game>:<date><suffix>" and drops the game's earlier days. */
export function saveDay(
  game: string,
  date: string,
  suffix: string,
  value: unknown,
) {
  try {
    for (const key of Object.keys(localStorage))
      if (
        new RegExp(`^${game}:\\d`).test(key) &&
        !key.startsWith(`${game}:${date}`)
      )
        localStorage.removeItem(key);
  } catch {}
  write(`${game}:${date}${suffix}`, value);
}

export type Streak = { last: string; count: number; best: number };

const dayBefore = (date: string) =>
  new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);

/** Counts a finished game. A day counts once. */
export function nextStreak(old: Streak | null, date: string): Streak {
  if (old && old.last >= date) return old;
  const count = old?.last === dayBefore(date) ? old.count + 1 : 1;
  return { last: date, count, best: Math.max(count, old?.best ?? 0) };
}

export const recordFinish = (game: string, date: string) =>
  write(`${game}:streak`, nextStreak(read<Streak>(`${game}:streak`), date));

/** The streak as of `date`: zero once a day has been missed. */
export function currentStreak(game: string, date: string): number {
  const streak = read<Streak>(`${game}:streak`);
  if (!streak) return 0;
  return streak.last >= dayBefore(date) ? streak.count : 0;
}
