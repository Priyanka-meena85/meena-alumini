import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  attachSessionCookie,
  clearSessionCookie,
  getSessionFromRequest,
  hashPasswordScrypt,
  verifyAdminMfa,
  verifyAdminPasscode,
  verifyMemberOtp,
  verifyPasswordScrypt,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeDatabaseForViewer } from "@/lib/sanitize";
import { getStrictCorsHeaders, sanitizePayloadStrings, verifySameOrigin } from "@/lib/security";
import { computeProfileCompletion } from "@/lib/seed-data";
import { nowIstString, readDatabase, writeDatabase } from "@/lib/store";
import { Member } from "@/lib/types";

export const dynamic = "force-dynamic";

const adminLoginSchema = z.object({
  mode: z.literal("admin_login"),
  role: z.string().min(2).max(60),
  actorName: z.string().min(2).max(80),
  passcode: z.string().min(4).max(120),
  mfaCode: z.string().max(16).optional(),
});

const memberLoginSchema = z.object({
  mode: z.literal("member_login"),
  identifier: z.string().min(2).max(120),
  password: z.string().max(120).optional(),
  otp: z.string().max(16).optional(),
  newPassword: z.string().min(6).max(120).optional(),
});

const memberSignupSchema = z.object({
  mode: z.literal("member_signup"),
  fullName: z.string().min(2).max(100),
  email: z.string().email().or(z.literal("")).default(""),
  phone: z.string().min(8).or(z.literal("")).default(""),
  password: z.string().min(6).max(120),
  department: z.string().min(2).default("CSE"),
  admissionYear: z.string().default("2022"),
  passingYear: z.string().default("2026"),
  degree: z.string().default("B.Tech"),
  category: z
    .enum(["Life Member", "Alumni Member", "Student Member", "Patron Member", "Honorary Fellow"])
    .default("Student Member"),
  address: z.string().optional(),
  city: z.string().default("Ajmer"),
  state: z.string().default("Rajasthan"),
  occupation: z.string().default("Student"),
  organization: z.string().default("GT ECA Meena Educational & Welfare Association"),
  designation: z.string().default("Student"),
  academicPercentage: z.number().min(0).max(100).optional(),
  familyIncomeInr: z.number().min(0).optional(),
});

const memberSetPasswordSchema = z.object({
  mode: z.literal("member_set_password"),
  newPassword: z.string().min(6).max(120),
});

const loginUnion = z.discriminatedUnion("mode", [
  adminLoginSchema,
  memberLoginSchema,
  memberSignupSchema,
  memberSetPasswordSchema,
]);

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  return NextResponse.json(
    { authenticated: Boolean(session), session },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Robots-Tag": "noindex",
        ...getStrictCorsHeaders(req),
      },
    }
  );
}

export async function POST(req: NextRequest) {
  const csrf = verifySameOrigin(req);
  if (!csrf.ok) return csrf.res;

  const ip = getClientIp(req);
  const rl = checkRateLimit(`auth:${ip}`, 25, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many authentication attempts. Please wait and try again." },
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
    return NextResponse.json(
      { error: "Invalid login or signup parameters.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = sanitizePayloadStrings(parsed.data);

  if (data.mode === "admin_login") {
    if (!verifyAdminPasscode(data.passcode)) {
      return NextResponse.json({ error: "Invalid Officer Passcode." }, { status: 401 });
    }
    if (!verifyAdminMfa(data.mfaCode)) {
      return NextResponse.json({ error: "Invalid or missing MFA verification code." }, { status: 401 });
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
      { headers: { "Cache-Control": "no-store, max-age=0", ...getStrictCorsHeaders(req) } }
    );
    attachSessionCookie(res, sessionData);
    return res;
  }

  if (data.mode === "member_set_password") {
    const activeSession = getSessionFromRequest(req);
    if (!activeSession || activeSession.kind !== "member") {
      return NextResponse.json({ error: "Sign in as a member first." }, { status: 401 });
    }
    const db = await readDatabase();
    const member = db.members.find((m) => m.id === activeSession.memberId);
    if (!member) {
      return NextResponse.json({ error: "Member account not found." }, { status: 404 });
    }
    member.passwordHash = hashPasswordScrypt(data.newPassword);
    member.history.unshift({
      timestamp: nowIstString(),
      actor: member.fullName,
      action: "Updated account password",
    });
    await writeDatabase(db);
    return NextResponse.json(
      { ok: true, message: "Password updated securely." },
      { headers: { "Cache-Control": "no-store, max-age=0", ...getStrictCorsHeaders(req) } }
    );
  }

  if (data.mode === "member_signup") {
    const emailLower = data.email.trim().toLowerCase();
    const phoneDigits = data.phone.replace(/\D/g, "").slice(-10);
    if (!emailLower && phoneDigits.length < 8) {
      return NextResponse.json(
        { error: "Provide at least an email address or a valid mobile number." },
        { status: 400 }
      );
    }

    const db = await readDatabase();
    const dup = db.members.find((m) => {
      const mPhone = m.phone.replace(/\D/g, "").slice(-10);
      return (
        (emailLower && m.email && m.email.toLowerCase() === emailLower) ||
        (phoneDigits.length >= 8 && mPhone.length >= 8 && mPhone === phoneDigits)
      );
    });
    if (dup) {
      return NextResponse.json(
        { error: `Account already exists for this email/mobile (${dup.id} · ${dup.fullName}). Please Sign In.` },
        { status: 409 }
      );
    }

    const maxNum = db.members.reduce((max, m) => {
      const match = m.id.match(/(\d+)$/);
      const val = match ? parseInt(match[1], 10) : 500;
      return Math.max(max, val);
    }, 506);
    const newId = `ECAM-2026-${String(maxNum + 1).padStart(4, "0")}`;

    const isStudent = data.category === "Student Member";
    const newMember: Member = {
      id: newId,
      fullName: data.fullName.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      passwordHash: hashPasswordScrypt(data.password),
      mobileVerified: Boolean(phoneDigits.length >= 8),
      emailVerified: Boolean(emailLower),
      college: "GT ECA Meena Educational & Welfare Association",
      admissionYear: data.admissionYear,
      passingYear: data.passingYear,
      batchYear: data.passingYear,
      department: data.department,
      degree: data.degree,
      qualification: `${data.degree} (${data.department})`,
      academicPercentage: data.academicPercentage,
      familyIncomeInr: data.familyIncomeInr,
      occupation: data.occupation || (isStudent ? "Student" : "Alumni Member"),
      organization: data.organization || "GT ECA Meena Educational & Welfare Association",
      designation: data.designation || (isStudent ? "Student Scholar" : "Alumni"),
      professionGroup: isStudent ? "Student" : "Engineer",
      category: data.category,
      address: data.address?.trim() || `${data.city}, ${data.state}`,
      city: data.city.trim() || "Ajmer",
      state: data.state.trim() || "Rajasthan",
      skills: [data.department, `Batch ${data.passingYear}`],
      status: "Approved",
      joinedDate: new Date().toISOString().slice(0, 10),
      isMentor: !isStudent,
      isBloodDonor: false,
      privacyPublicDirectory: true,
      bio: `${data.category} · ${data.department} (Batch ${data.admissionYear}–${data.passingYear}).`,
      profileCompletion: 0,
      history: [
        {
          timestamp: nowIstString(),
          actor: data.fullName.trim(),
          action: "Signed up with password & joined GT ECA Meena Directory",
        },
      ],
    };
    newMember.profileCompletion = computeProfileCompletion(newMember);
    db.members.unshift(newMember);
    await writeDatabase(db);

    const sessionData = {
      kind: "member" as const,
      memberId: newMember.id,
      fullName: newMember.fullName,
    };
    const sanitized = sanitizeDatabaseForViewer(db, {
      ...sessionData,
      exp: Math.floor(Date.now() / 1000) + 43200,
    });
    const createdClean = sanitized.members.find((m) => m.id === newMember.id);

    const res = NextResponse.json(
      { ok: true, authenticated: true, session: sessionData, member: createdClean, db: sanitized },
      { headers: { "Cache-Control": "no-store, max-age=0", ...getStrictCorsHeaders(req) } }
    );
    attachSessionCookie(res, sessionData);
    return res;
  }

  // member_login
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

  if (member.passwordHash) {
    if (!data.password || !verifyPasswordScrypt(data.password, member.passwordHash)) {
      return NextResponse.json({ error: "Invalid account password." }, { status: 401 });
    }
  } else {
    const validOtp = data.otp ? verifyMemberOtp(data.otp) : false;
    const claimingPassword = Boolean(data.newPassword && data.newPassword.length >= 6 && validOtp);
    if (!validOtp && !claimingPassword) {
      return NextResponse.json(
        {
          error:
            "This SANGAM—2026 profile has not set a password yet. Enter verification OTP (or set a new password with OTP) to claim your account.",
        },
        { status: 401 }
      );
    }
    if (data.newPassword && data.newPassword.length >= 6) {
      member.passwordHash = hashPasswordScrypt(data.newPassword);
      member.history.unshift({
        timestamp: nowIstString(),
        actor: member.fullName,
        action: "Claimed SANGAM—2026 profile and set account password",
      });
      await writeDatabase(db);
    }
  }

  const sessionData = {
    kind: "member" as const,
    memberId: member.id,
    fullName: member.fullName,
  };
  const res = NextResponse.json(
    { ok: true, authenticated: true, session: sessionData },
    { headers: { "Cache-Control": "no-store, max-age=0", ...getStrictCorsHeaders(req) } }
  );
  attachSessionCookie(res, sessionData);
  return res;
}

export async function DELETE(req: NextRequest) {
  const csrf = verifySameOrigin(req);
  if (!csrf.ok) return csrf.res;

  const res = NextResponse.json(
    { ok: true, authenticated: false, session: null },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Robots-Tag": "noindex",
        ...getStrictCorsHeaders(req),
      },
    }
  );
  clearSessionCookie(res);
  return res;
}
