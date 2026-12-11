"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { MessageSquare, X, Send, Sparkles, ArrowRight, Square, Wrench } from "lucide-react";
import {
  parseJsonEventStream,
  readUIMessageStream,
  uiMessageChunkSchema,
  type UIMessageChunk,
} from "ai";
import type { SahayakUIMessage } from "@/lib/ai/sahayak-agent";
import { usePlatform } from "./PlatformContext";

interface FallbackMeta {
  linkHref?: string;
  linkLabel?: string;
}

const TOOL_LABELS: Record<string, string> = {
  "tool-searchScholarships": "Checked scholarships",
  "tool-verifyRecord": "Verified registry record",
  "tool-findMentorsAndOpportunities": "Searched mentors & jobs",
  "tool-searchPitchesAndStartups": "Checked startup pitches",
  "tool-getPlatformOverview": "Loaded live platform stats",
};

export function AiAssistantWidget() {
  const { db } = usePlatform();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [agentMode, setAgentMode] = useState<"ai-sdk" | "offline">("ai-sdk");
  const abortRef = useRef<AbortController | null>(null);

  const [messages, setMessages] = useState<SahayakUIMessage[]>([
    {
      id: "welcome-1",
      role: "assistant",
      parts: [
        {
          type: "text",
          text: "Namaste! I am Association Sahayak. Ask me about internships, jobs & referrals, open scholarships & eligibility, pitching a final-year startup or freelance service, mentors, or QR verification.",
        },
      ],
    },
  ]);
  const [fallbackLinks, setFallbackLinks] = useState<Record<string, FallbackMeta>>({});

  const replyOffline = (q: string): { text: string; linkHref?: string; linkLabel?: string } => {
    const lower = q.toLowerCase();
    if (lower.includes("pitch") || lower.includes("startup") || lower.includes("freelance") || lower.includes("criteria")) {
      const pitchCount = db.pitches?.length ?? 0;
      return {
        text: `There are currently ${pitchCount} live pitches in our Community Feed. Students, freelancers, and final-year teams can score their startup against our 100-point rubric (Team 20, Impact 25, MVP 25, Tech 15, Sustainability 15 — 70+ auto-shortlists for incubation) and receive Alumni/Association support.`,
        linkHref: "/community#pitches",
        linkLabel: "Open Pitch Feed & Startup Criteria",
      };
    }
    if (lower.includes("intern") || lower.includes("job") || lower.includes("career") || lower.includes("psu") || lower.includes("referral")) {
      return {
        text: `Explore ${db.opportunities.length} active career/internship postings and connect with ${db.mentors.length} verified SANGAM—2026 alumni mentors for referrals, GATE/RAS preparation, and technical mock interviews.`,
        linkHref: "/opportunities",
        linkLabel: "Explore Internships & Jobs",
      };
    }
    if (lower.includes("scholarship") || lower.includes("merit") || lower.includes("eligible") || lower.includes("fee")) {
      return {
        text: `There are ${db.scholarships.length} active GT ECA Meena scholarship schemes (₹18,000–₹35,000). Sign in to your Student Portal to see schemes matched to your Academic % and Income automatically, or run our Eligibility Finder.`,
        linkHref: "/portal/member?panel=student",
        linkLabel: "Check Eligible Scholarships",
      };
    }
    if (lower.includes("welfare") || lower.includes("laptop") || lower.includes("hostel") || lower.includes("emergency")) {
      return {
        text: "Students can submit confidential requests for exam fee relief, hostel support, books, or laptops in the Welfare Portal. Verified cases are assigned directly to a committee member.",
        linkHref: "/welfare",
        linkLabel: "Go to Welfare Portal",
      };
    }
    if (lower.includes("member") || lower.includes("id") || lower.includes("card") || lower.includes("qr")) {
      return {
        text: `We currently have ${db.members.length} registered members. Every approved member receives a unique Digital ID Card with QR verification in the Member Portal.`,
        linkHref: "/portal/member",
        linkLabel: "View Digital ID Card",
      };
    }
    if (lower.includes("mentor") || lower.includes("job") || lower.includes("intern") || lower.includes("ras") || lower.includes("gate")) {
      return {
        text: `Connect 1-on-1 with ${db.mentors.length} verified mentors (Software Engineers, RAS Officers, RVPNL Engineers, Entrepreneurs) or explore ${db.opportunities.length} active job & referral listings.`,
        linkHref: "/community",
        linkLabel: "Explore Mentors & Directory",
      };
    }
    if (lower.includes("donat") || lower.includes("fund") || lower.includes("transparency") || lower.includes("upi")) {
      return {
        text: "You can contribute to dedicated Scholarship, Emergency, Girls Empowerment, or Education Development funds with instant receipts and live fund utilization dashboards.",
        linkHref: "/donate",
        linkLabel: "View Transparency & Donate",
      };
    }
    if (lower.includes("admin") || lower.includes("erp") || lower.includes("audit")) {
      return {
        text: "Committee office-bearers can manage approvals, scholarships, finance, and review immutable audit logs in the role-based Admin ERP.",
        linkHref: "/portal/admin",
        linkLabel: "Open Admin ERP",
      };
    }
    return {
      text: "I can help you navigate Scholarships, Student Welfare Assistance, Digital Membership ID, 1-on-1 Mentorship, Events, or Transparent Donations. Pick a topic or open the Member Portal!",
      linkHref: "/education",
      linkLabel: "Explore Education Hub",
    };
  };

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;

    const userMsg: SahayakUIMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      parts: [{ type: "text", text: trimmed }],
    };
    const nextHistory = [...messages, userMsg];
    const assistantId = `assistant-${Date.now() + 1}`;
    setMessages(nextHistory);
    setInput("");
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextHistory }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        if (res.status === 503) {
          setAgentMode("offline");
          const offline = replyOffline(trimmed);
          setFallbackLinks((prev) => ({
            ...prev,
            [assistantId]: { linkHref: offline.linkHref, linkLabel: offline.linkLabel },
          }));
          setMessages([
            ...nextHistory,
            {
              id: assistantId,
              role: "assistant",
              parts: [{ type: "text", text: offline.text }],
            },
          ]);
          return;
        }
        const errJson = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errJson.error || "Unable to reach AI agent.");
      }

      setAgentMode("ai-sdk");
      const parsedStream = parseJsonEventStream({
        stream: res.body,
        schema: uiMessageChunkSchema,
      });

      const chunkStream = parsedStream.pipeThrough(
        new TransformStream<
          { success: true; value: UIMessageChunk } | { success: false; error: unknown },
          UIMessageChunk
        >({
          transform(chunk, ctrl) {
            if (chunk.success) {
              ctrl.enqueue(chunk.value);
            }
          },
        })
      );

      let hasAssistantText = false;
      for await (const streamedMsg of readUIMessageStream<SahayakUIMessage>({
        stream: chunkStream,
      })) {
        if (
          streamedMsg.parts.some(
            (p) => p.type === "text" && typeof p.text === "string" && p.text.trim().length > 0
          )
        ) {
          hasAssistantText = true;
        }
        setMessages([...nextHistory, { ...streamedMsg, id: assistantId }]);
      }

      if (!hasAssistantText) {
        setAgentMode("offline");
        const offline = replyOffline(trimmed);
        setFallbackLinks((prev) => ({
          ...prev,
          [assistantId]: { linkHref: offline.linkHref, linkLabel: offline.linkLabel },
        }));
        setMessages([
          ...nextHistory,
          {
            id: assistantId,
            role: "assistant",
            parts: [{ type: "text", text: offline.text }],
          },
        ]);
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") {
        return;
      }
      const offline = replyOffline(trimmed);
      setFallbackLinks((prev) => ({
        ...prev,
        [assistantId]: { linkHref: offline.linkHref, linkLabel: offline.linkLabel },
      }));
      setMessages([
        ...nextHistory,
        {
          id: assistantId,
          role: "assistant",
          parts: [{ type: "text", text: offline.text }],
        },
      ]);
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  const quickPrompts = [
    "Find internships & PSU jobs",
    "Which scholarships am I eligible for?",
    "How to pitch a final-year startup?",
    "Verify ID SGM-2022-0449",
  ];

  return (
    <div className="no-print fixed bottom-20 md:bottom-5 right-3 sm:right-5 z-50">
      {open ? (
        <div className="w-[calc(100vw-1.5rem)] sm:w-[390px] rounded-xl bg-ivory border-2 border-gold shadow-2xl overflow-hidden flex flex-col max-h-[min(540px,72dvh)]">
          <div className="bg-navy text-ivory px-4 py-3.5 flex items-center justify-between border-b border-gold/40">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gold/20 border border-gold flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-gold" />
              </div>
              <div>
                <p className="text-sm font-semibold leading-none">Association Sahayak</p>
                <p className="text-[11px] text-gold mt-1">
                  {agentMode === "ai-sdk" ? "Vercel AI SDK ToolLoopAgent" : "Instant Local Guide"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                abortRef.current?.abort();
                setOpen(false);
              }}
              className="p-1 text-ivory/75 hover:text-gold cursor-pointer"
              aria-label="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 space-y-3 overflow-y-auto flex-1 bg-ivory">
            {messages.map((m) => {
              const meta = fallbackLinks[m.id];
              const toolBadges = m.parts.filter((p) => p.type.startsWith("tool-"));
              const textParts = m.parts.filter(
                (p): p is Extract<SahayakUIMessage["parts"][number], { type: "text" }> =>
                  p.type === "text"
              );

              return (
                <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed space-y-1.5 ${
                      m.role === "user"
                        ? "bg-navy text-ivory"
                        : "bg-ivory-soft text-navy border border-navy/15"
                    }`}
                  >
                    {toolBadges.length > 0 && (
                      <div className="flex flex-wrap gap-1 pb-1">
                        {toolBadges.map((tb, idx) => (
                          <span
                            key={`${m.id}-tool-${idx}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gold/15 border border-gold/40 text-[10px] font-semibold text-navy"
                          >
                            <Wrench className="w-2.5 h-2.5 text-gold-deep" />
                            {TOOL_LABELS[tb.type] ?? tb.type.replace("tool-", "")}
                          </span>
                        ))}
                      </div>
                    )}

                    {textParts.map((tp, idx) => (
                      <p key={`${m.id}-txt-${idx}`} className="whitespace-pre-wrap">
                        {tp.text}
                      </p>
                    ))}

                    {meta?.linkHref && meta?.linkLabel && (
                      <Link
                        href={meta.linkHref}
                        onClick={() => setOpen(false)}
                        className="mt-1 inline-flex items-center gap-1 font-semibold text-navy underline decoration-gold underline-offset-4 hover:text-gold-deep"
                      >
                        {meta.linkLabel} <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}

            {isStreaming && (
              <div className="text-[11px] text-navy/65 italic px-1">
                Sahayak is checking records...
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => void sendPrompt(qp)}
                  className="text-[11px] px-2.5 py-1 rounded-full border border-gold/60 bg-gold/10 text-navy hover:bg-gold/25 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSend} className="p-2.5 border-t border-navy/12 bg-ivory-soft flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about scholarships, ID verification, mentors..."
              className="flex-1 bg-ivory border border-navy/20 rounded-md px-3 py-2 text-xs text-navy placeholder:text-navy/50 focus:outline-none focus:border-gold"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="p-2 rounded-md bg-navy text-gold hover:bg-navy-deep transition-colors cursor-pointer"
                aria-label="Stop generating"
              >
                <Square className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                className="p-2 rounded-md bg-navy text-gold hover:bg-navy-deep transition-colors cursor-pointer"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-full bg-navy text-ivory border border-gold shadow-xl hover:bg-navy-deep transition-transform hover:-translate-y-0.5 cursor-pointer min-h-[44px]"
        >
          <MessageSquare className="w-4 h-4 text-gold" />
          <span className="text-xs font-semibold tracking-wide">AI Sahayak</span>
        </button>
      )}
    </div>
  );
}
