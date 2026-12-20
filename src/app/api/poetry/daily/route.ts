import type { NextRequest } from "next/server";
import { getSet } from "@/lib/poetry/server";
import { isLevel } from "@/lib/poetry/types";
import { TEST_MODE } from "@/lib/test-mode";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const level = params.get("level");
  const test = params.get("test");
  if (!isLevel(level)) {
    return Response.json({ error: "Unknown level" }, { status: 400 });
  }
  if (test && (!TEST_MODE || test.length > 40)) {
    return Response.json({ error: "Test mode is off" }, { status: 403 });
  }
  return Response.json(getSet(level, new Date(), test ?? undefined), {
    headers: { "Cache-Control": "no-store" },
  });
}
