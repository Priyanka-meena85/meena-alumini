import { createAgentUIStreamResponse } from "ai";
import { createSahayakAgent } from "@/lib/ai/sahayak-agent";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function hasAiCredentials(): boolean {
  return Boolean(
    process.env.AI_GATEWAY_API_KEY?.trim() ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
      process.env.GEMINI_API_KEY?.trim() ||
      process.env.OPENAI_API_KEY?.trim() ||
      process.env.OLLAMA_API_KEY?.trim() ||
      process.env.VERCEL_OIDC_TOKEN?.trim()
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

  if (!hasAiCredentials()) {
    return Response.json(
      {
        error:
          "AI credentials are not configured. Set GOOGLE_GENERATIVE_AI_API_KEY, GEMINI_API_KEY, OPENAI_API_KEY, OLLAMA_API_KEY, or AI_GATEWAY_API_KEY locally, or enable Vercel OIDC in production.",
        code: "AI_AUTH_MISSING",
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
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json(
      { error: "Request body must include a non-empty messages array." },
      { status: 400 }
    );
  }

  try {
    return await createAgentUIStreamResponse({
      agent: createSahayakAgent(),
      uiMessages: messages,
      abortSignal: request.signal,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to run AI agent.";
    return Response.json({ error: message }, { status: 500 });
  }
}
