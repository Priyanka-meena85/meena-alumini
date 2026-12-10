import { createAgentUIStreamResponse } from "ai";
import { sahayakAgent } from "@/lib/ai/sahayak-agent";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function hasGatewayCredentials(): boolean {
  return Boolean(
    process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim()
  );
}

export async function POST(request: Request) {
  const csrf = verifySameOrigin(request);
  if (!csrf.ok) return csrf.res;

  const ip = getClientIp(request);
  const rl = checkRateLimit(`chat:${ip}`, 25, 5 * 60 * 1000);
  if (!rl.allowed) {
    return Response.json(
      { error: "Too many AI requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  if (!hasGatewayCredentials()) {
    return Response.json(
      {
        error:
          "AI Gateway credentials are not configured. Set AI_GATEWAY_API_KEY locally or enable Vercel OIDC in production.",
        code: "AI_GATEWAY_AUTH_MISSING",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const messages = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(messages)) {
    return Response.json({ error: "Request body must include a messages array." }, { status: 400 });
  }

  try {
    return await createAgentUIStreamResponse({
      agent: sahayakAgent,
      uiMessages: messages,
      abortSignal: request.signal,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to run AI agent.";
    return Response.json({ error: message }, { status: 500 });
  }
}
