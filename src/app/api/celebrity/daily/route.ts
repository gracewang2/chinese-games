import type { NextRequest } from "next/server";
import { getPuzzle } from "@/lib/celebrity/server";
import { TEST_MODE } from "@/lib/test-mode";

export async function GET(request: NextRequest) {
  const test = request.nextUrl.searchParams.get("test");
  if (test && (!TEST_MODE || test.length > 40)) {
    return Response.json({ error: "Test mode is off" }, { status: 403 });
  }
  return Response.json(getPuzzle(new Date(), test ?? undefined), {
    headers: { "Cache-Control": "no-store" },
  });
}
