"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MessageSquare, X, Send, Sparkles, ArrowRight } from "lucide-react";
import { usePlatform } from "./PlatformContext";

interface ChatMessage {
  role: "assistant" | "user";
  text: string;
  linkHref?: string;
  linkLabel?: string;
}

export function AiAssistantWidget() {
  const { db } = usePlatform();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Namaste! I am the ECA Meena Association Sahayak. Ask me about open scholarships, student welfare requests, digital membership IDs, mentors, or upcoming events.",
    },
  ]);

  const replyForQuery = (q: string): ChatMessage => {
    const lower = q.toLowerCase();
    if (lower.includes("scholarship") || lower.includes("merit") || lower.includes("eligible") || lower.includes("fee")) {
      return {
        role: "assistant",
        text: `There are currently ${db.scholarships.length} active scholarship programs (including Merit Excellence ₹25,000 and Sudarshan Need-Based Grant ₹35,000). Use our Smart Eligibility Finder to check your match and apply online.`,
        linkHref: "/education",
        linkLabel: "Open Scholarship Finder",
      };
    }
    if (lower.includes("welfare") || lower.includes("laptop") || lower.includes("hostel") || lower.includes("emergency")) {
      return {
        role: "assistant",
        text: "Students can submit confidential requests for exam fee relief, hostel support, books, or laptops in the Welfare Portal. Verified cases are assigned directly to a committee member.",
        linkHref: "/welfare",
        linkLabel: "Go to Welfare Portal",
      };
    }
    if (lower.includes("member") || lower.includes("id") || lower.includes("card") || lower.includes("qr")) {
      return {
        role: "assistant",
        text: `We currently have ${db.members.length} registered members. Every approved member receives a unique Digital ID Card with QR verification in the Member Portal.`,
        linkHref: "/portal/member",
        linkLabel: "View Digital ID Card",
      };
    }
    if (lower.includes("mentor") || lower.includes("job") || lower.includes("intern") || lower.includes("ras") || lower.includes("gate")) {
      return {
        role: "assistant",
        text: `Connect 1-on-1 with ${db.mentors.length} verified mentors (Software Engineers, RAS Officers, RVPNL Engineers, Entrepreneurs) or explore ${db.opportunities.length} active job & referral listings.`,
        linkHref: "/community",
        linkLabel: "Explore Mentors & Directory",
      };
    }
    if (lower.includes("donat") || lower.includes("fund") || lower.includes("transparency") || lower.includes("upi")) {
      return {
        role: "assistant",
        text: "You can contribute to dedicated Scholarship, Emergency, Girls Empowerment, or Education Development funds with instant receipts and live fund utilization dashboards.",
        linkHref: "/donate",
        linkLabel: "View Transparency & Donate",
      };
    }
    if (lower.includes("admin") || lower.includes("erp") || lower.includes("audit")) {
      return {
        role: "assistant",
        text: "Committee office-bearers can manage approvals, scholarships, finance, and review immutable audit logs in the role-based Admin ERP.",
        linkHref: "/portal/admin",
        linkLabel: "Open Admin ERP",
      };
    }
    return {
      role: "assistant",
      text: "I can help you navigate Scholarships, Student Welfare Assistance, Digital Membership ID, 1-on-1 Mentorship, Events, or Transparent Donations. Pick a topic or open the Member Portal!",
      linkHref: "/education",
      linkLabel: "Explore Education Hub",
    };
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    const response = replyForQuery(trimmed);
    setMessages((prev) => [...prev, { role: "user", text: trimmed }, response]);
    setInput("");
  };

  const quickPrompts = [
    "Which scholarships are open?",
    "How do I get a Digital ID Card?",
    "Book a RAS / Tech mentor",
    "Request exam fee assistance",
  ];

  return (
    <div className="no-print fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="w-[340px] sm:w-[380px] rounded-xl bg-ivory border-2 border-gold shadow-2xl overflow-hidden flex flex-col max-h-[520px]">
          <div className="bg-navy text-ivory px-4 py-3.5 flex items-center justify-between border-b border-gold/40">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gold/20 border border-gold flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-gold" />
              </div>
              <div>
                <p className="text-sm font-semibold leading-none">Association Sahayak</p>
                <p className="text-[11px] text-gold mt-1">Verified Platform Guide</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 text-ivory/75 hover:text-gold cursor-pointer"
              aria-label="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 space-y-3 overflow-y-auto flex-1 bg-ivory">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "bg-navy text-ivory"
                      : "bg-ivory-soft text-navy border border-navy/15"
                  }`}
                >
                  <p>{m.text}</p>
                  {m.linkHref && m.linkLabel && (
                    <Link
                      href={m.linkHref}
                      onClick={() => setOpen(false)}
                      className="mt-2 inline-flex items-center gap-1 font-semibold text-navy underline decoration-gold underline-offset-4 hover:text-gold-deep"
                    >
                      {m.linkLabel} <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => {
                    const response = replyForQuery(qp);
                    setMessages((prev) => [...prev, { role: "user", text: qp }, response]);
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-full border border-gold/60 bg-gold/10 text-navy hover:bg-gold/25 transition-colors cursor-pointer"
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
              placeholder="Ask about scholarships, welfare, ID..."
              className="flex-1 bg-ivory border border-navy/20 rounded-md px-3 py-2 text-xs text-navy placeholder:text-navy/50 focus:outline-none focus:border-gold"
            />
            <button
              type="submit"
              className="p-2 rounded-md bg-navy text-gold hover:bg-navy-deep transition-colors cursor-pointer"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-navy text-ivory border border-gold shadow-xl hover:bg-navy-deep transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-gold" />
          <span className="text-xs font-semibold tracking-wide">AI Sahayak</span>
        </button>
      )}
    </div>
  );
}
