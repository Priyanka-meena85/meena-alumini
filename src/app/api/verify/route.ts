import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { findPublicVerificationMatch } from "@/lib/sanitize";
import { readDatabase } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`verify:${ip}`, 60, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification requests. Please retry shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const code = req.nextUrl.searchParams.get("code")?.trim() ?? "";
  if (!code) {
    return NextResponse.json({ found: false, match: null }, { status: 200 });
  }

  const db = await readDatabase();
  const match = findPublicVerificationMatch(db, code);
  return NextResponse.json(
    { found: Boolean(match), match },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
