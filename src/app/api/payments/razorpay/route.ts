import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getStrictCorsHeaders, verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

const createOrderSchema = z.object({
  amountInr: z.number().min(100).max(5000000),
  fund: z.string().min(2).max(120),
  donorName: z.string().min(2).max(120).optional(),
});

const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(4).max(120),
  razorpay_payment_id: z.string().min(4).max(120),
  razorpay_signature: z.string().min(16).max(200),
});

export async function POST(req: NextRequest) {
  const csrf = verifySameOrigin(req);
  if (!csrf.ok) return csrf.res;

  const ip = getClientIp(req);
  const rl = checkRateLimit(`razorpay:${ip}`, 25, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many payment attempts. Please retry shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid contribution amount or fund." }, { status: 400 });
  }

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const amountInr = Math.round(parsed.data.amountInr);

  if (!keyId || !keySecret) {
    const upiVpa = "ecameena.welfare@sbi";
    const upiLink = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(
      "GT ECA Meena Association"
    )}&am=${amountInr}&cu=INR&tn=${encodeURIComponent(parsed.data.fund)}`;
    return NextResponse.json(
      {
        ok: true,
        configured: false,
        mode: "manual_upi",
        upiVpa,
        upiLink,
      },
      { headers: getStrictCorsHeaders(req) }
    );
  }

  try {
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountInr * 100,
        currency: "INR",
        receipt: `ECAM_${Date.now()}`,
        notes: {
          fund: parsed.data.fund,
          donorName: parsed.data.donorName || "Well-Wisher",
        },
      }),
    });

    if (!orderRes.ok) {
      return NextResponse.json(
        { error: "Razorpay gateway returned an error while creating order." },
        { status: 502, headers: getStrictCorsHeaders(req) }
      );
    }

    const order = (await orderRes.json()) as { id: string; amount: number; currency: string };
    return NextResponse.json(
      {
        ok: true,
        configured: true,
        mode: "razorpay",
        keyId,
        order,
      },
      { headers: getStrictCorsHeaders(req) }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to contact Razorpay gateway." },
      { status: 502, headers: getStrictCorsHeaders(req) }
    );
  }
}

export async function PUT(req: NextRequest) {
  const csrf = verifySameOrigin(req);
  if (!csrf.ok) return csrf.res;

  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keySecret) {
    return NextResponse.json({ error: "Razorpay credentials are not configured." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = verifyPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Missing Razorpay verification signature fields." }, { status: 400 });
  }

  const expected = createHmac("sha256", keySecret)
    .update(`${parsed.data.razorpay_order_id}|${parsed.data.razorpay_payment_id}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(parsed.data.razorpay_signature, "utf8");
  const valid =
    expectedBuf.length === actualBuf.length && timingSafeEqual(expectedBuf, actualBuf);

  if (!valid) {
    return NextResponse.json({ error: "Invalid Razorpay payment signature." }, { status: 400 });
  }

  return NextResponse.json(
    { ok: true, verified: true, paymentId: parsed.data.razorpay_payment_id },
    { headers: getStrictCorsHeaders(req) }
  );
}
