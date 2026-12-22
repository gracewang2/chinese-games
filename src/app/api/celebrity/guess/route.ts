import { play } from "@/lib/celebrity/server";
import { type GuessRequest, HINTS } from "@/lib/celebrity/types";

function isGuessRequest(body: GuessRequest | null): body is GuessRequest {
  return (
    !!body &&
    typeof body.seed === "string" &&
    body.seed.length <= 50 &&
    Number.isInteger(body.shown) &&
    body.shown >= 1 &&
    body.shown <= HINTS &&
    ["guess", "skip", "giveUp"].includes(body.action) &&
    (body.action !== "guess" ||
      (typeof body.guess === "string" && body.guess.length <= 60))
  );
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = isGuessRequest(body) ? play(body, new Date()) : null;
  return result
    ? Response.json(result)
    : Response.json({ error: "Invalid guess" }, { status: 400 });
}
