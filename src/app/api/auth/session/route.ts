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
import { verifyFirebaseIdToken } from "@/lib/firebase-server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeDatabaseForViewer } from "@/lib/sanitize";
import { getStrictCorsHeaders, sanitizePayloadStrings, verifySameOrigin } from "@/lib/security";
import { computeProfileCompletion } from "@/lib/seed-data";
import { appendAuditLog, nowIstString, pushNotification, readDatabase, writeDatabase } from "@/lib/store";
import { sendTransactionalEmail } from "@/lib/mailer";
import { AdminRole, Member, PlatformDatabase } from "@/lib/types";

export const dynamic = "force-dynamic";

function findMemberByIdentifier(db: PlatformDatabase, identifier: string) {
  const rawTrimmed = identifier.trim().toLowerCase();
  const cleaned = identifier.replace(/\s+/g, "").toLowerCase();
  const digits = identifier.replace(/\D/g, "").slice(-10);
  return db.members.find((m) => {
    const phoneDigitsList = m.phone
      .split(",")
      .map((p) => p.replace(/\D/g, "").slice(-10))
      .filter((p) => p.length >= 8);
    return (
      m.id.toLowerCase() === cleaned ||
      (m.email && m.email.toLowerCase() === rawTrimmed) ||
      (digits.length >= 8 && phoneDigitsList.includes(digits))
    );
  });
}

function parseEmailList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

const adminLoginSchema = z.object({
  mode: z.literal("admin_login"),
  role: z.string().min(2).max(60),
  actorName: z.string().min(2).max(80),
  passcode: z.string().min(4).max(120),
  mfaCode: z.string().max(16).optional(),
});

const firebaseOAuthSchema = z.object({
  mode: z.literal("firebase_oauth"),
  idToken: z.string().min(20),
  targetPortal: z.enum(["member", "admin"]).default("member"),
  passwordForLocalSync: z.string().min(6).max(120).optional(),
  signupProfile: z
    .object({
      fullName: z.string().min(2).max(100).optional(),
      phone: z.string().max(30).optional(),
      department: z.string().max(40).optional(),
      admissionYear: z.string().max(10).optional(),
      passingYear: z.string().max(10).optional(),
      degree: z.string().max(30).optional(),
      category: z
        .enum(["Life Member", "Alumni Member", "Student Member", "Patron Member", "Honorary Fellow"])
        .optional(),
      city: z.string().max(60).optional(),
      state: z.string().max(60).optional(),
      occupation: z.string().max(80).optional(),
      organization: z.string().max(120).optional(),
      designation: z.string().max(80).optional(),
    })
    .optional(),
});

const memberLoginSchema = z.object({
  mode: z.literal("member_login"),
  identifier: z.string().min(2).max(120),
  password: z.string().min(1).max(120),
});

const memberOtpRequestSchema = z.object({
  mode: z.literal("member_otp_request"),
  identifier: z.string().min(2).max(120),
});

const memberOtpLoginSchema = z.object({
  mode: z.literal("member_login_otp"),
  identifier: z.string().min(2).max(120),
  otp: z.string().min(3).max(10),
});

const memberSignupSchema = z.object({
  mode: z.literal("member_signup"),
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(8).or(z.literal("")).default(""),
  password: z.string().min(6).max(120),
  firebaseIdToken: z.string().optional(),
  department: z.string().min(2).default("CSE"),
  admissionYear: z.string().default("2022"),
  passingYear: z.string().default("2026"),
  degree: z.string().default("B.Tech"),
  category: z
    .enum(["Life Member", "Alumni Member", "Student Member", "Patron Member", "Honorary Fellow"])
    .default("Alumni Member"),
  address: z.string().optional(),
  city: z.string().default("Ajmer"),
  state: z.string().default("Rajasthan"),
  occupation: z.string().default("Software Engineer"),
  organization: z.string().default("Engineering College Ajmer"),
  designation: z.string().default("Alumni Member"),
  academicPercentage: z.number().min(0).max(100).optional(),
  familyIncomeInr: z.number().min(0).optional(),
});

const memberSetPasswordSchema = z.object({
  mode: z.literal("member_set_password"),
  newPassword: z.string().min(6).max(120),
});

const loginUnion = z.discriminatedUnion("mode", [
  adminLoginSchema,
  firebaseOAuthSchema,
  memberLoginSchema,
  memberOtpRequestSchema,
  memberOtpLoginSchema,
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
  const rl = checkRateLimit(`auth:${ip}`, 30, 5 * 60 * 1000);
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

  if (data.mode === "firebase_oauth") {
    let verified;
    try {
      verified = await verifyFirebaseIdToken(data.idToken);
    } catch (err) {
      return NextResponse.json(
        { error: (err as Error).message || "Could not verify Google / Firebase session." },
        { status: 401 }
      );
    }

    const db = await readDatabase();

    if (data.targetPortal === "admin") {
      const superAdmins = parseEmailList(process.env.SUPER_ADMIN_EMAIL);
      const allowedAdmins = parseEmailList(process.env.ADMIN_ALLOWED_EMAILS);
      const matchedMember = db.members.find(
        (m) => m.email && m.email.toLowerCase() === verified.email
      );

      let resolvedRole: AdminRole | null = null;
      if (superAdmins.includes(verified.email)) {
        resolvedRole = "Super Admin";
      } else if (matchedMember?.assignedAdminRole && matchedMember.status === "Approved") {
        resolvedRole = matchedMember.assignedAdminRole;
      } else if (allowedAdmins.includes(verified.email)) {
        resolvedRole = matchedMember?.assignedAdminRole || "General Secretary";
      }

      if (!resolvedRole) {
        return NextResponse.json(
          {
            error: `Google account (${verified.email}) is not authorized for Admin CRM access. Ask the Super Admin to assign a Committee Role to your email or configure SUPER_ADMIN_EMAIL.`,
          },
          { status: 403 }
        );
      }

      const actorName = matchedMember?.fullName || verified.name;
      appendAuditLog(db, actorName, resolvedRole, "Signed in via Google Gmail OAuth", verified.email);
      await writeDatabase(db);

      const sessionData = {
        kind: "admin" as const,
        role: resolvedRole,
        actorName,
      };
      const res = NextResponse.json(
        { ok: true, authenticated: true, session: sessionData },
        { headers: { "Cache-Control": "no-store, max-age=0", ...getStrictCorsHeaders(req) } }
      );
      attachSessionCookie(res, sessionData);
      return res;
    }

    // Member / Student portal login via verified Google / Firebase token
    let member = db.members.find(
      (m) =>
        (m.firebaseUid && m.firebaseUid === verified.uid) ||
        (m.email && m.email.toLowerCase() === verified.email)
    );
    const isNewMember = !member;

    if (member) {
      if (member.status === "Blocked" || member.status === "Suspended" || member.status === "Deactivated") {
        return NextResponse.json(
          { error: `Your account (${member.id}) is currently ${member.status}. Contact Association Governance.` },
          { status: 403 }
        );
      }
      let dirty = false;
      if (!member.firebaseUid) {
        member.firebaseUid = verified.uid;
        dirty = true;
      }
      if (!member.emailVerified && verified.emailVerified) {
        member.emailVerified = true;
        dirty = true;
      }
      if (data.passwordForLocalSync) {
        member.passwordHash = hashPasswordScrypt(data.passwordForLocalSync);
        dirty = true;
      }
      if (dirty) {
        await writeDatabase(db);
      }
    } else {
      // First-time Google Gmail / Firebase user -> provision CRM record cleanly as Pending for admin verification
      const maxNum = db.members.reduce((max, m) => {
        const match = m.id.match(/(\d+)$/);
        const val = match ? parseInt(match[1], 10) : 500;
        return Math.max(max, val);
      }, 506);
      const newId = `ECAM-2026-${String(maxNum + 1).padStart(4, "0")}`;
      const prof = data.signupProfile;
      const category = prof?.category || "Alumni Member";
      const isStudent = category === "Student Member";
      const passingYear = prof?.passingYear?.trim() || "2026";
      const admissionYear = prof?.admissionYear?.trim() || "2022";

      member = {
        id: newId,
        fullName: prof?.fullName?.trim() || verified.name,
        email: verified.email,
        phone: prof?.phone?.trim() || "",
        passwordHash: data.passwordForLocalSync ? hashPasswordScrypt(data.passwordForLocalSync) : undefined,
        firebaseUid: verified.uid,
        mobileVerified: false,
        emailVerified: verified.emailVerified || true,
        college: "Engineering College Ajmer",
        admissionYear,
        passingYear,
        batchYear: passingYear,
        department: prof?.department?.trim() || "CSE",
        degree: prof?.degree?.trim() || "B.Tech",
        qualification: `${prof?.degree?.trim() || "B.Tech"} (${prof?.department?.trim() || "CSE"})`,
        occupation: prof?.occupation?.trim() || (isStudent ? "Student" : "Alumni Member"),
        organization: prof?.organization?.trim() || "Engineering College Ajmer",
        designation: prof?.designation?.trim() || (isStudent ? "Student Member" : "Alumni Member"),
        professionGroup: isStudent ? "Student" : "Engineer",
        category,
        city: prof?.city?.trim() || "Ajmer",
        state: prof?.state?.trim() || "Rajasthan",
        skills: [prof?.department?.trim() || "CSE", `Batch ${passingYear}`],
        status: "Pending",
        joinedDate: new Date().toISOString().slice(0, 10),
        isMentor: false,
        isBloodDonor: false,
        privacyPublicDirectory: true,
        bio: `${category} enrolled via Google / Firebase Authentication.`,
        profileCompletion: 0,
        history: [
          {
            timestamp: nowIstString(),
            actor: prof?.fullName?.trim() || verified.name,
            action: "Created account via Google / Firebase OAuth (Pending Admin Verification)",
          },
        ],
      };
      member.profileCompletion = computeProfileCompletion(member);
      db.members.unshift(member);
      pushNotification(
        db,
        "Admin",
        "New OAuth Member Registration",
        `${member.fullName} (${member.email}) signed up via Google OAuth and awaits verification.`,
        "In-App"
      );
      pushNotification(
        db,
        member.id,
        "Welcome to ECA Meena Association",
        `Your account (${member.id}) was created via ${verified.email}. Complete your profile details while our committee verifies your membership.`,
        "Email"
      );
      await writeDatabase(db);
      void sendTransactionalEmail({
        to: member.email,
        subject: `Welcome (${member.id}) — GT ECA Meena Association`,
        text: `Dear ${member.fullName},\n\nYour account (${member.id}) has been created via ${verified.email} and awaits Membership Coordinator verification.\n\nJai Meenesh,\nGT ECA Meena Educational & Welfare Association`,
      });
    }

    const sessionData = {
      kind: "member" as const,
      memberId: member.id,
      fullName: member.fullName,
    };
    const sanitized = sanitizeDatabaseForViewer(db, {
      ...sessionData,
      exp: Math.floor(Date.now() / 1000) + 43200,
    });
    const cleanMember = sanitized.members.find((m) => m.id === member!.id);

    const res = NextResponse.json(
      { ok: true, authenticated: true, session: sessionData, member: cleanMember, db: sanitized, isNewMember },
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
      { ok: true, message: "Password saved securely." },
      { headers: { "Cache-Control": "no-store, max-age=0", ...getStrictCorsHeaders(req) } }
    );
  }

  if (data.mode === "member_signup") {
    const emailLower = data.email.trim().toLowerCase();
    const phoneDigits = data.phone.replace(/\D/g, "").slice(-10);

    let firebaseUid: string | undefined;
    if (data.firebaseIdToken) {
      try {
        const verified = await verifyFirebaseIdToken(data.firebaseIdToken);
        if (verified.email !== emailLower) {
          return NextResponse.json({ error: "Verified Firebase email mismatch." }, { status: 400 });
        }
        firebaseUid = verified.uid;
      } catch (err) {
        return NextResponse.json(
          { error: (err as Error).message || "Invalid Firebase signup token." },
          { status: 401 }
        );
      }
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
      email: emailLower,
      phone: data.phone.trim(),
      passwordHash: hashPasswordScrypt(data.password),
      firebaseUid,
      mobileVerified: Boolean(phoneDigits.length >= 8),
      emailVerified: Boolean(firebaseUid),
      college: "Engineering College Ajmer",
      admissionYear: data.admissionYear,
      passingYear: data.passingYear,
      batchYear: data.passingYear,
      department: data.department,
      degree: data.degree,
      qualification: `${data.degree} (${data.department})`,
      academicPercentage: data.academicPercentage,
      familyIncomeInr: data.familyIncomeInr,
      occupation: data.occupation || (isStudent ? "Student" : "Alumni Member"),
      organization: data.organization || "Engineering College Ajmer",
      designation: data.designation || (isStudent ? "Student Scholar" : "Alumni Member"),
      professionGroup: isStudent ? "Student" : "Engineer",
      category: data.category,
      address: data.address?.trim() || `${data.city}, ${data.state}`,
      city: data.city.trim() || "Ajmer",
      state: data.state.trim() || "Rajasthan",
      skills: [data.department, `Batch ${data.passingYear}`],
      status: "Pending",
      joinedDate: new Date().toISOString().slice(0, 10),
      isMentor: false,
      isBloodDonor: false,
      privacyPublicDirectory: true,
      bio: `${data.category} · ${data.department} (Batch ${data.admissionYear}–${data.passingYear}).`,
      profileCompletion: 0,
      history: [
        {
          timestamp: nowIstString(),
          actor: data.fullName.trim(),
          action: "Signed up with email & password (Pending Admin Verification)",
        },
      ],
    };
    newMember.profileCompletion = computeProfileCompletion(newMember);
    db.members.unshift(newMember);
    pushNotification(
      db,
      "Admin",
      "New Member Sign-Up",
      `${newMember.fullName} (${newMember.email}) created an account and awaits approval.`,
      "In-App"
    );
    pushNotification(
      db,
      newMember.id,
      "Registration Received",
      `Welcome ${newMember.fullName}! Your membership (${newMember.id}) is Pending committee verification.`,
      "Email"
    );
    await writeDatabase(db);
    void sendTransactionalEmail({
      to: newMember.email,
      subject: `Registration Received (${newMember.id}) — GT ECA Meena Association`,
      text: `Dear ${newMember.fullName},\n\nYour registration (${newMember.id}) has been received and is queued for Membership Coordinator approval.\nOnce approved, your QR Digital Member ID Card will activate in the Member Portal.\n\nJai Meenesh,\nGT ECA Meena Educational & Welfare Association`,
    });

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

  if (data.mode === "member_otp_request") {
    const db = await readDatabase();
    const member = findMemberByIdentifier(db, data.identifier);
    if (!member) {
      return NextResponse.json({ error: "No matching account found for that mobile number or Member ID." }, { status: 404 });
    }
    if (member.status === "Blocked" || member.status === "Suspended" || member.status === "Deactivated") {
      return NextResponse.json(
        { error: `Your account (${member.id}) is currently ${member.status}. Contact Association Governance.` },
        { status: 403 }
      );
    }
    // Demo OTP dispatch: a real deployment would trigger an SMS gateway here.
    return NextResponse.json(
      { ok: true, message: `A one-time passcode has been sent to the mobile number on file for ${member.id}.` },
      { headers: { "Cache-Control": "no-store, max-age=0", ...getStrictCorsHeaders(req) } }
    );
  }

  if (data.mode === "member_login_otp") {
    const db = await readDatabase();
    const member = findMemberByIdentifier(db, data.identifier);
    if (!member) {
      return NextResponse.json({ error: "No matching account found for that mobile number or Member ID." }, { status: 404 });
    }
    if (member.status === "Blocked" || member.status === "Suspended" || member.status === "Deactivated") {
      return NextResponse.json(
        { error: `Your account (${member.id}) is currently ${member.status}. Contact Association Governance.` },
        { status: 403 }
      );
    }
    if (!verifyMemberOtp(data.otp)) {
      return NextResponse.json({ error: "Invalid or expired OTP. Please request a new one." }, { status: 401 });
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

  // member_login (strict email / ID / phone + password verification; no 1-click bypass)
  const db = await readDatabase();
  const member = findMemberByIdentifier(db, data.identifier);

  if (!member) {
    return NextResponse.json({ error: "No matching account found for that email or Member ID." }, { status: 404 });
  }

  if (member.status === "Blocked" || member.status === "Suspended" || member.status === "Deactivated") {
    return NextResponse.json(
      { error: `Your account (${member.id}) is currently ${member.status}. Contact Association Governance.` },
      { status: 403 }
    );
  }

  if (!member.passwordHash) {
    return NextResponse.json(
      {
        error:
          "This account uses Google Gmail OAuth or has no password set yet. Sign in with Google (Gmail) using the matching email.",
      },
      { status: 401 }
    );
  }

  if (!verifyPasswordScrypt(data.password, member.passwordHash)) {
    return NextResponse.json({ error: "Invalid account password." }, { status: 401 });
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
