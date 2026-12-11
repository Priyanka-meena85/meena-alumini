import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { getSessionFromRequest } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getStrictCorsHeaders, verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");

function sanitizeFileName(original: string): string {
  const base = path.basename(original || "document.pdf")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .slice(0, 80);
  return base || "document.pdf";
}

export async function POST(req: NextRequest) {
  const csrf = verifySameOrigin(req);
  if (!csrf.ok) return csrf.res;

  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in through Member Portal before uploading verification files." },
      { status: 401, headers: getStrictCorsHeaders(req) }
    );
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`upload:${ip}`, 20, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many uploads. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const formData = await req.formData();
    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return NextResponse.json({ error: "No valid file attached." }, { status: 400 });
    }
    if (fileEntry.size <= 0 || fileEntry.size > MAX_BYTES) {
      return NextResponse.json({ error: "File size must be between 1 byte and 5 MB." }, { status: 400 });
    }
    if (!ALLOWED_MIME.has(fileEntry.type)) {
      return NextResponse.json(
        { error: "Only PDF, JPG, PNG, and WEBP documents are supported." },
        { status: 400 }
      );
    }

    const safeName = `${Date.now()}-${randomUUID().slice(0, 8)}-${sanitizeFileName(fileEntry.name)}`;
    const buffer = Buffer.from(await fileEntry.arrayBuffer());

    const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
    if (blobToken) {
      const blobRes = await fetch(`https://blob.vercel-storage.com/ecameena/${encodeURIComponent(safeName)}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${blobToken}`,
          "Content-Type": fileEntry.type,
          "x-add-random-suffix": "0",
        },
        body: buffer,
      });

      if (blobRes.ok) {
        const blobData = (await blobRes.json()) as { url?: string };
        if (blobData.url) {
          return NextResponse.json(
            {
              ok: true,
              storage: "vercel-blob",
              fileName: fileEntry.name,
              url: blobData.url,
              sizeBytes: fileEntry.size,
            },
            { headers: getStrictCorsHeaders(req) }
          );
        }
      }
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, safeName), buffer);

    return NextResponse.json(
      {
        ok: true,
        storage: "local-disk",
        fileName: fileEntry.name,
        url: `/api/upload?file=${encodeURIComponent(safeName)}`,
        sizeBytes: fileEntry.size,
      },
      { headers: getStrictCorsHeaders(req) }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to store uploaded file." },
      { status: 500, headers: getStrictCorsHeaders(req) }
    );
  }
}

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required to access uploaded documents." }, { status: 401 });
  }

  const rawFile = req.nextUrl.searchParams.get("file");
  if (!rawFile) {
    return NextResponse.json({ error: "Missing file parameter." }, { status: 400 });
  }

  const safeFile = path.basename(rawFile);
  const fullPath = path.join(UPLOAD_DIR, safeFile);

  try {
    const fileBuf = await fs.readFile(fullPath);
    const ext = path.extname(safeFile).toLowerCase();
    const contentType =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".png"
        ? "image/png"
        : ext === ".webp"
        ? "image/webp"
        : "image/jpeg";

    return new NextResponse(fileBuf, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${safeFile}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch {
    return NextResponse.json({ error: "Uploaded file not found." }, { status: 404 });
  }
}
