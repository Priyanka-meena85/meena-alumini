import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { AdminRole } from "./types";

export const SESSION_COOKIE_NAME = "ecameena_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export type AuthSession =
  | {
      kind: "admin";
      role: AdminRole;
      actorName: string;
      exp: number;
    }
  | {
      kind: "member";
      memberId: string;
      fullName: string;
      exp: number;
    };

function getAuthSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured) return configured;

  // Fallback derived key so builds and zero-config preview deployments still sign cookies.
  // Configure AUTH_SECRET in production for cross-instance secret rotation control.
  const seed = process.env.VERCEL_PROJECT_ID || process.cwd() || "ecameena-platform-local";
  return crypto.createHash("sha256").update(`ecameena-hmac-v1:${seed}`).digest("hex");
}

function sha256Equal(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function hashPasswordScrypt(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derivedHex = crypto.scryptSync(password, salt, 64).toString("hex");
  const a = Buffer.from(derivedHex, "hex");
  const b = Buffer.from(expectedHex, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyAdminPasscode(passcode: string): boolean {
  const scryptHash = process.env.ADMIN_PASSCODE_HASH?.trim();
  if (scryptHash) {
    return verifyPasswordScrypt(passcode.trim(), scryptHash);
  }
  const expected = process.env.ADMIN_PASSCODE?.trim() || "ECAMEENA-2026";
  return sha256Equal(passcode.trim(), expected);
}

export function verifyAdminMfa(mfaCode: string | undefined): boolean {
  const expectedMfa = process.env.ADMIN_MFA_CODE?.trim();
  if (!expectedMfa) return true;
  if (!mfaCode || !mfaCode.trim()) return false;
  return sha256Equal(mfaCode.trim(), expectedMfa);
}

export function verifyMemberOtp(otp: string): boolean {
  const expected = process.env.MEMBER_DEMO_OTP?.trim() || "2026";
  return sha256Equal(otp.trim(), expected);
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function createSessionToken(
  session: Omit<AuthSession, "exp">,
  ttlSeconds = SESSION_TTL_SECONDS
): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const fullSession = { ...session, exp } as AuthSession;
  const payloadB64 = Buffer.from(JSON.stringify(fullSession), "utf-8").toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): AuthSession | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf-8")) as AuthSession;
    if (!parsed || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (parsed.kind === "admin" && typeof parsed.role === "string" && typeof parsed.actorName === "string") {
      return parsed;
    }
    if (parsed.kind === "member" && typeof parsed.memberId === "string" && typeof parsed.fullName === "string") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function getSessionFromRequest(req: NextRequest | Request): AuthSession | null {
  if ("cookies" in req && typeof req.cookies?.get === "function") {
    const cookieVal = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    return verifySessionToken(cookieVal);
  }
  const cookieHeader = req.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!match) return null;
  const value = decodeURIComponent(match.slice(SESSION_COOKIE_NAME.length + 1));
  return verifySessionToken(value);
}

export function attachSessionCookie(res: NextResponse, session: Omit<AuthSession, "exp">): void {
  const token = createSessionToken(session);
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
