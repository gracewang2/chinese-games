import { describe } from "@/lib/chengyu/server";
import { MAX_CHAIN } from "@/lib/chengyu/types";

/** The current meanings and stories of 成语 in a saved game. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const words: unknown = body?.words;
  if (
    !Array.isArray(words) ||
    words.length > MAX_CHAIN + 3 ||
    !words.every((w) => typeof w === "string" && w.length <= 40)
  )
    return Response.json({ error: "Invalid words" }, { status: 400 });
  return Response.json(describe(words));
}
