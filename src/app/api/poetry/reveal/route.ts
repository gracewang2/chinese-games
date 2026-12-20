import { getReveal } from "@/lib/poetry/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const reveal = typeof body?.id === "string" ? getReveal(body.id) : null;
  return reveal
    ? Response.json(reveal)
    : Response.json({ error: "Unknown question" }, { status: 404 });
}
