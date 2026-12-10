import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^0\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^::1$/i,
  /^fc00:/i,
  /^fe80:/i,
];

/**
 * Strips script tags, inline JS URIs/event handlers, and unsafe control chars.
 */
export function stripDangerousText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<\/?[^>]+(>|$)/g, "")
    .replace(/(?:javascript|vbscript|data:text\/html)\s*:/gi, "")
    .replace(/\bon\w+\s*=/gi, "")
    .trim();
}

/**
 * Recursively sanitizes string fields within a plain object/array payload.
 */
export function sanitizePayloadStrings<T>(input: T): T {
  if (typeof input === "string") {
    return stripDangerousText(input) as unknown as T;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizePayloadStrings(item)) as unknown as T;
  }
  if (input && typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      out[k] = sanitizePayloadStrings(v);
    }
    return out as T;
  }
  return input;
}

/**
 * SSRF & XSS safe external URL check (allows empty or public http(s) URLs only).
 */
export function isSafeExternalUrl(raw: string | undefined | null): boolean {
  if (!raw || !raw.trim()) return true;
  const trimmed = raw.trim();
  if (/^(?:javascript|vbscript|data|file):/i.test(trimmed)) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return false;
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal"
  ) {
    return false;
  }

  if (PRIVATE_IP_PATTERNS.some((re) => re.test(host))) {
    return false;
  }

  return true;
}

/**
 * Neutralizes CSV/Excel formula injection (=, +, -, @, tab, CR) on export/import.
 */
export function neutralizeCsvFormula(val: string): string {
  const s = val.replace(/\u0000/g, "");
  if (/^[=+\-@\t\r]/.test(s)) {
    return `'${s}`;
  }
  return s;
}

function getAllowedHosts(req: NextRequest | Request): Set<string> {
  const hosts = new Set<string>();
  const reqHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (reqHost) hosts.add(reqHost.toLowerCase());

  if ("nextUrl" in req && req.nextUrl?.host) {
    hosts.add(req.nextUrl.host.toLowerCase());
  }

  for (const envHost of [
    process.env.VERCEL_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
  ]) {
    if (!envHost) continue;
    try {
      const normalized = envHost.startsWith("http") ? new URL(envHost).host : envHost;
      if (normalized) hosts.add(normalized.toLowerCase());
    } catch {
      // Ignore malformed env host
    }
  }
  return hosts;
}

/**
 * Enforces same-origin CSRF protection for state-changing requests.
 */
export function verifySameOrigin(req: NextRequest | Request): { ok: true } | { ok: false; res: NextResponse } {
  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  const allowedHosts = getAllowedHosts(req);

  const checkUrlHost = (urlStr: string | null): boolean => {
    if (!urlStr) return true;
    try {
      const parsed = new URL(urlStr);
      return allowedHosts.has(parsed.host.toLowerCase());
    } catch {
      return false;
    }
  };

  if (origin && !checkUrlHost(origin)) {
    return {
      ok: false,
      res: NextResponse.json({ error: "Cross-origin request blocked (CSRF protection)." }, { status: 403 }),
    };
  }

  if (!origin && referer && !checkUrlHost(referer)) {
    return {
      ok: false,
      res: NextResponse.json({ error: "Untrusted referer blocked (CSRF protection)." }, { status: 403 }),
    };
  }

  return { ok: true };
}

/**
 * Returns strict same-origin CORS headers (never wildcard '*').
 */
export function getStrictCorsHeaders(req: NextRequest | Request): Record<string, string> {
  const origin = req.headers.get("origin");
  const headers: Record<string, string> = {
    Vary: "Origin",
  };
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (getAllowedHosts(req).has(parsed.host.toLowerCase())) {
        headers["Access-Control-Allow-Origin"] = origin;
        headers["Access-Control-Allow-Credentials"] = "true";
        headers["Access-Control-Allow-Methods"] = "GET, POST, DELETE, OPTIONS";
        headers["Access-Control-Allow-Headers"] = "Content-Type";
      }
    } catch {
      // Ignore invalid origin
    }
  }
  return headers;
}

/**
 * Constant-time HMAC-SHA256 webhook signature verifier.
 */
export function verifyHmacWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string | undefined
): boolean {
  if (!secret || !signatureHeader) return false;
  const cleanSig = signatureHeader.replace(/^sha256=/i, "").trim();
  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const sigBuf = Buffer.from(cleanSig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
