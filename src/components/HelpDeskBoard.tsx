"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  MessageCircleQuestion,
  MapPin,
  CheckCircle2,
  Send,
  GraduationCap,
  Clock,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { HelpRequest } from "@/lib/types";

const HELP_CATEGORIES: HelpRequest["category"][] = [
  "Relocation",
  "Medical Advice",
  "Mentorship",
  "Career Guidance",
  "General",
];

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function HelpDeskBoard() {
  const { db, session, mutatePlatform, notify } = usePlatform();

  // Post-request form state
  const [category, setCategory] = useState<HelpRequest["category"]>("General");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("");
  const [postError, setPostError] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);

  // Reply state, keyed by helpRequestId
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyBusyIds, setReplyBusyIds] = useState<Record<string, boolean>>({});
  const [replyErrors, setReplyErrors] = useState<Record<string, string>>({});

  // Resolve state, keyed by helpRequestId
  const [resolveBusyIds, setResolveBusyIds] = useState<Record<string, boolean>>({});

  const sortedRequests = useMemo(
    () =>
      [...db.helpRequests].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [db.helpRequests]
  );

  const handlePostRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || session.kind !== "member") return;
    setPostError(null);

    if (title.trim().length < 4) {
      setPostError("Please enter a short title (at least 4 characters).");
      return;
    }
    if (description.trim().length < 10) {
      setPostError("Please describe your request clearly (at least 10 characters).");
      return;
    }
    if (city.trim().length < 2) {
      setPostError("Please enter your city.");
      return;
    }

    const authorMember = db.members.find((m) => m.id === session.memberId);

    setIsPosting(true);
    const res = await mutatePlatform("post_help_request", {
      authorId: session.memberId,
      authorName: session.fullName,
      authorBatch: authorMember?.batchYear ?? "",
      category,
      title: title.trim(),
      description: description.trim(),
      city: city.trim(),
    });
    setIsPosting(false);

    if (!res.ok) {
      setPostError(res.error ?? "Unable to post your request.");
      return;
    }

    setTitle("");
    setDescription("");
    setCity("");
    setCategory("General");
    notify("Your request has been posted to the Help & Support Desk.");
  };

  const handleReply = async (helpRequestId: string) => {
    const text = (replyDrafts[helpRequestId] ?? "").trim();
    if (text.length < 2) {
      setReplyErrors((prev) => ({ ...prev, [helpRequestId]: "Please write a short reply." }));
      return;
    }
    setReplyErrors((prev) => ({ ...prev, [helpRequestId]: "" }));
    setReplyBusyIds((prev) => ({ ...prev, [helpRequestId]: true }));
    const res = await mutatePlatform("reply_help_request", { helpRequestId, text });
    setReplyBusyIds((prev) => ({ ...prev, [helpRequestId]: false }));

    if (!res.ok) {
      setReplyErrors((prev) => ({ ...prev, [helpRequestId]: res.error ?? "Unable to send reply." }));
      return;
    }
    setReplyDrafts((prev) => ({ ...prev, [helpRequestId]: "" }));
    notify("Reply posted.");
  };

  const handleResolve = async (helpRequestId: string) => {
    setResolveBusyIds((prev) => ({ ...prev, [helpRequestId]: true }));
    const res = await mutatePlatform("resolve_help_request", { helpRequestId });
    setResolveBusyIds((prev) => ({ ...prev, [helpRequestId]: false }));
    if (res.ok) {
      notify("Request marked as resolved.");
    }
  };

  return (
    <div className="space-y-8">
      {/* Post form or sign-in prompt */}
      {session ? (
        session.kind === "member" ? (
          <form
            onSubmit={handlePostRequest}
            className="card-ivory-elevated rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <MessageCircleQuestion className="w-5 h-5 text-gold-deep" />
              <h3 className="font-editorial text-lg font-bold text-navy">Post a Request</h3>
            </div>

            {postError && (
              <div className="rounded-lg bg-gold/15 border border-gold px-3.5 py-2.5 text-xs font-semibold text-navy">
                {postError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-3">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as HelpRequest["category"])}
                  aria-label="Request category"
                  className="w-full px-3 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                >
                  {HELP_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-6">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Short title, e.g. 'Moving to Pune — need housing tips'"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy placeholder:text-navy/45 focus:outline-none focus:border-gold"
                />
              </div>
              <div className="md:col-span-3">
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy placeholder:text-navy/45 focus:outline-none focus:border-gold"
                />
              </div>
            </div>

            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what kind of help you're looking for..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy placeholder:text-navy/45 focus:outline-none focus:border-gold"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPosting}
                className="btn-gold px-5 py-2.5 rounded-md text-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                {isPosting ? "Posting..." : "Post Request"}
              </button>
            </div>
          </form>
        ) : null
      ) : (
        <div className="card-ivory-elevated rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-navy/75">
            Sign in to post your own request on the Help &amp; Support Desk.
          </p>
          <Link href="/portal/member" className="btn-navy px-4 py-2 rounded-md text-xs cursor-pointer">
            Sign in to post a request
          </Link>
        </div>
      )}

      {/* Request board */}
      {sortedRequests.length === 0 ? (
        <div className="card-ivory rounded-2xl p-10 text-center">
          <p className="font-editorial text-lg font-bold text-navy">No requests posted yet</p>
          <p className="text-sm text-navy/70 mt-1">Be the first to ask the community for help.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sortedRequests.map((hr) => {
            const isOpen = hr.status === "Open";
            const canResolve =
              isOpen &&
              session &&
              ((session.kind === "member" && session.memberId === hr.authorId) ||
                session.kind === "admin");
            const canReply = isOpen && Boolean(session);

            return (
              <article key={hr.id} className="card-ivory rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-navy/8 border border-navy/15 text-[11px] font-semibold text-navy/80">
                      {hr.category}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        isOpen ? "badge-gold" : "bg-navy/10 text-navy/55"
                      }`}
                    >
                      {hr.status}
                    </span>
                  </div>

                  <h3 className="font-editorial text-lg font-bold text-navy mt-3">{hr.title}</h3>
                  <p className="text-sm text-navy/80 mt-1.5 leading-relaxed">{hr.description}</p>

                  <div className="mt-3 space-y-1.5 text-xs text-navy/70">
                    <p className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-gold-deep shrink-0" />
                      <span>{hr.city}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <GraduationCap className="w-3.5 h-3.5 text-gold-deep shrink-0" />
                      <span>
                        {hr.authorName} · Batch {hr.authorBatch}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-gold-deep shrink-0" />
                      <span>{formatDate(hr.createdAt)}</span>
                    </p>
                  </div>

                  {/* Reply thread */}
                  {hr.replies.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-navy/10 space-y-2.5">
                      <p className="text-[11px] uppercase tracking-wider font-bold text-navy/60">
                        {hr.replies.length} {hr.replies.length === 1 ? "Reply" : "Replies"}
                      </p>
                      {hr.replies.map((r) => (
                        <div key={r.id} className="rounded-lg bg-ivory-soft border border-navy/12 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-navy">{r.authorName}</p>
                            <p className="text-[10px] text-navy/55">{formatDate(r.createdAt)}</p>
                          </div>
                          <p className="text-xs text-navy/80 mt-1 leading-relaxed">{r.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-navy/10 space-y-3">
                  {canReply && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={replyDrafts[hr.id] ?? ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [hr.id]: e.target.value }))
                          }
                          placeholder="Write a reply..."
                          className="w-full px-3 py-2 rounded-lg bg-ivory border border-navy/20 text-xs text-navy placeholder:text-navy/45 focus:outline-none focus:border-gold"
                        />
                        <button
                          type="button"
                          disabled={Boolean(replyBusyIds[hr.id])}
                          onClick={() => handleReply(hr.id)}
                          className="btn-navy px-3 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
                        >
                          <Send className="w-3.5 h-3.5 text-gold" />
                          {replyBusyIds[hr.id] ? "Sending..." : "Reply"}
                        </button>
                      </div>
                      {replyErrors[hr.id] && (
                        <p className="text-[11px] font-semibold text-navy/80">{replyErrors[hr.id]}</p>
                      )}
                    </div>
                  )}

                  {canResolve && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={Boolean(resolveBusyIds[hr.id])}
                        onClick={() => handleResolve(hr.id)}
                        className="btn-outline-navy px-3.5 py-1.5 rounded-md text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {resolveBusyIds[hr.id] ? "Updating..." : "Mark Resolved"}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
