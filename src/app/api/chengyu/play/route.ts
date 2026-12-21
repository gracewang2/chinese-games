import { play } from "@/lib/chengyu/server";
import { MAX_CHAIN, type PlayRequest } from "@/lib/chengyu/types";

const isShort = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;

function isPlayRequest(body: PlayRequest | null): body is PlayRequest {
  return (
    !!body &&
    isShort(body.seed, 40) &&
    Array.isArray(body.chain) &&
    body.chain.length <= MAX_CHAIN &&
    body.chain.every((word) => isShort(word, 40)) &&
    ["play", "hint", "giveUp"].includes(body.action) &&
    (body.action !== "play" || isShort(body.word, 100))
  );
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = isPlayRequest(body) ? play(body) : null;
  return result
    ? Response.json(result)
    : Response.json({ error: "Invalid move" }, { status: 400 });
}
