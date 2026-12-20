import { checkGuess } from "@/lib/poetry/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const { id, guess, isLast } = body ?? {};
  const result =
    typeof id === "string" && typeof guess === "string" && guess.length <= 100
      ? checkGuess(id, guess, isLast === true)
      : null;
  return result
    ? Response.json(result)
    : Response.json({ error: "Invalid guess" }, { status: 400 });
}
