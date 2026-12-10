import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  attachSessionCookie,
  clearSessionCookie,
  getSessionFromRequest,
  verifyAdminPasscode,
  verifyMemberOtp,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { readDatabase } from "@/lib/store";

export const dynamic = "force-dynamic";

const adminLoginSchema = z.object({
  mode: z.literal("admin_login"),
  role: z.string().min(2).max(60),
  actorName: z.string().min(2).max(80),
  passcode: z.string().min(4).max(120),
});

const memberLoginSchema = z.object({
  mode: z.literal("member_login"),
  identifier: z.string().min(2).max(120),
  otp: z.string().min(4).max(16),
});

const loginUnion = z.discriminatedUnion("mode", [adminLoginSchema, memberLoginSchema]);

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  return NextResponse.json(
    { authenticated: Boolean(session), session },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`auth:${ip}`, 20, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = loginUnion.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid login parameters" }, { status: 400 });
  }

  const data = parsed.data;

  if (data.mode === "admin_login") {
    if (!verifyAdminPasscode(data.passcode)) {
      return NextResponse.json({ error: "Invalid Officer Passcode." }, { status: 401 });
    }
    const db = await readDatabase();
    const knownRole =
      data.role === "Super Admin" ||
      Boolean(db.rolePermissions?.[data.role]) ||
      [
        "President",
        "Vice President",
        "General Secretary",
        "Treasurer",
        "Education Committee",
        "Welfare Committee",
        "Event Coordinator",
        "Membership Coordinator",
        "Content Manager",
        "Auditor",
      ].includes(data.role);

    if (!knownRole) {
      return NextResponse.json({ error: `Unknown role '${data.role}'.` }, { status: 400 });
    }

    const sessionData = {
      kind: "admin" as const,
      role: data.role,
      actorName: data.actorName.trim(),
    };
    const res = NextResponse.json(
      { ok: true, authenticated: true, session: sessionData },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
    attachSessionCookie(res, sessionData);
    return res;
  }

  // member_login
  if (!verifyMemberOtp(data.otp)) {
    return NextResponse.json({ error: "Invalid verification OTP." }, { status: 401 });
  }

  const db = await readDatabase();
  const rawTrimmed = data.identifier.trim().toLowerCase();
  const cleaned = data.identifier.replace(/\s+/g, "").toLowerCase();
  const digits = data.identifier.replace(/\D/g, "").slice(-10);

  const member = db.members.find((m) => {
    const phoneDigitsList = m.phone
      .split(",")
      .map((p) => p.replace(/\D/g, "").slice(-10))
      .filter((p) => p.length >= 8);
    return (
      m.id.toLowerCase() === cleaned ||
      (m.email && m.email.toLowerCase() === cleaned) ||
      m.fullName.trim().toLowerCase() === rawTrimmed ||
      (digits.length >= 8 && phoneDigitsList.includes(digits))
    );
  });

  if (!member) {
    return NextResponse.json({ error: "No matching member record found." }, { status: 404 });
  }

  const sessionData = {
    kind: "member" as const,
    memberId: member.id,
    fullName: member.fullName,
  };
  const res = NextResponse.json(
    { ok: true, authenticated: true, session: sessionData },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
  attachSessionCookie(res, sessionData);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json(
    { ok: true, authenticated: false, session: null },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
  clearSessionCookie(res);
  return res;
}
