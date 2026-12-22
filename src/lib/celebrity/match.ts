/**
 * Makes a typed name comparable: drops spaces and punctuation (so "Andy Lau",
 * "andylau" and "周 杰伦" match), ignores case and full-width letters, and turns
 * Traditional characters into Simplified with the given converter.
 */
export function normalizeName(
  input: string,
  toSimplified: (s: string) => string,
): string {
  const kept = input
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
  return toSimplified(kept);
}

/** True if the guess is the name or one of the accepted other answers. */
export function isMatch(
  guess: string,
  person: { name: string; aliases: string[] },
  toSimplified: (s: string) => string,
): boolean {
  const typed = normalizeName(guess, toSimplified);
  if (!typed) return false;
  return [person.name, ...person.aliases].some(
    (answer) => normalizeName(answer, toSimplified) === typed,
  );
}
