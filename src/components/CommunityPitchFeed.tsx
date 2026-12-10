"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Handshake,
  MessageSquare,
  Rocket,
  Send,
  Sparkles,
  ThumbsUp,
  Briefcase,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { PitchPost } from "@/lib/types";

export function CommunityPitchFeed() {
  const {
    db,
    session,
    activeMemberId,
    loginMember,
    signupMember,
    mutatePlatform,
    notify,
  } = usePlatform();
  const [demoSwitching, setDemoSwitching] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"latest" | "likes" | "score">("latest");
  const [composerOpen, setComposerOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  // Composer Form State
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<PitchPost["category"]>("Final-Year Startup");
  const [authorRole, setAuthorRole] = useState<PitchPost["authorRole"]>("Final-Year Founder");
  const [askType, setAskType] = useState<PitchPost["askType"]>("Mentorship");
  const [fundingGoalInr, setFundingGoalInr] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [summary, setSummary] = useState("");
  const [tagsText, setTagsText] = useState("");

  // Final-Year Startup Selection Criteria (100-point rubric)
  const [includeCriteria, setIncludeCriteria] = useState(true);
  const [teamScore, setTeamScore] = useState(16);
  const [impactScore, setImpactScore] = useState(20);
  const [mvpScore, setMvpScore] = useState(18);
  const [techScore, setTechScore] = useState(12);
  const [sustainScore, setSustainScore] = useState(12);

  // Comment & Alumni Support Drawer States
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [supportModalPitchId, setSupportModalPitchId] = useState<string | null>(null);
  const [supportActionType, setSupportActionType] = useState<
    "Support & Mentor" | "Fund / Sponsor" | "Get / Hire Product"
  >("Support & Mentor");
  const [supportAmount, setSupportAmount] = useState("");
  const [supportNote, setSupportNote] = useState("");
  const [busyPitchAction, setBusyPitchAction] = useState<string | null>(null);

  const currentMember = useMemo(() => {
    if (session?.kind === "member") {
      return db.members.find((m) => m.id === session.memberId) ?? null;
    }
    return db.members.find((m) => m.id === activeMemberId) ?? null;
  }, [db.members, session, activeMemberId]);

  const totalStartupScore = teamScore + impactScore + mvpScore + techScore + sustainScore;
  const selectionTier =
    totalStartupScore >= 70
      ? "Recommended for Incubation Panel (70+)"
      : totalStartupScore >= 50
      ? "Eligible for Mentorship Fast-Track (50–69)"
      : "Early Idea Stage (<50)";

  const filteredPitches = useMemo(() => {
    const base = (db.pitches ?? []).filter((p) =>
      categoryFilter === "All" ? true : p.category === categoryFilter
    );
    if (sortBy === "likes") {
      return [...base].sort((a, b) => b.likesCount - a.likesCount);
    }
    if (sortBy === "score") {
      return [...base].sort((a, b) => (b.startupScore ?? 0) - (a.startupScore ?? 0));
    }
    return base;
  }, [db.pitches, categoryFilter, sortBy]);

  const handleDemoPitchAuth = async (role: "founder" | "alumni") => {
    setDemoSwitching(role);
    try {
      if (role === "alumni") {
        const mentorId = db.mentors[0]?.memberId || "SGM-1998-0001";
        let res = await loginMember(mentorId, { otp: "2026" });
        if (!res.ok) {
          res = await loginMember(mentorId, { password: "Showcase@2026" });
        }
        if (res.ok) {
          notify(`Showcase Mode: Signed in as Alumni Supporter (${mentorId}) to Like, Comment & Back Startups.`);
        } else {
          notify(res.error || "Unable to switch to Alumni Supporter.");
        }
        return;
      }

      const demoEmail = "founder.demo2026@ecameena.org";
      let res = await loginMember(demoEmail, { password: "Showcase@2026" });
      if (!res.ok) {
        const signupRes = await signupMember({
          fullName: "Aarav Meena",
          email: demoEmail,
          phone: "+91 98290 20261",
          password: "Showcase@2026",
          department: "CSE",
          admissionYear: "2022",
          passingYear: "2026",
          degree: "B.Tech",
          category: "Student Member",
          city: "Ajmer",
          state: "Rajasthan",
          occupation: "Final-Year Startup Founder",
          organization: "CampusGrid Innovation Lab",
          designation: "Final-Year Founder & Product Lead",
          academicPercentage: 86.5,
          familyIncomeInr: 240000,
        });
        if (!signupRes.ok) {
          res = await loginMember(demoEmail, { password: "Showcase@2026" });
        }
      }
      setAuthorRole("Final-Year Founder");
      setComposerOpen(true);
      notify("Showcase Mode: Signed in as Final-Year Student Founder — Pitch Composer Ready.");
    } finally {
      setDemoSwitching(null);
    }
  };

  const handlePublishPitch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      notify("Please sign in first to publish a pitch.");
      return;
    }
    if (title.trim().length < 4 || summary.trim().length < 15) {
      notify("Please enter a headline (4+ chars) and clear pitch summary (15+ chars).");
      return;
    }
    setIsPublishing(true);
    const authorId = session.kind === "member" ? session.memberId : `ADMIN-${session.role}`;
    const authorName =
      session.kind === "member" ? currentMember?.fullName || session.fullName : session.actorName;
    const authorBatch =
      session.kind === "member"
        ? `Batch ${currentMember?.batchYear || "2026"} · ${currentMember?.department || "ECA"}`
        : session.role;

    const tags = tagsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Record<string, unknown> = {
      authorId,
      authorName,
      authorBatch,
      authorRole,
      title: title.trim(),
      category,
      askType,
      fundingGoalInr: fundingGoalInr.trim() ? Number(fundingGoalInr) : undefined,
      demoUrl: demoUrl.trim() || undefined,
      summary: summary.trim(),
      tags,
    };

    if (includeCriteria || category === "Final-Year Startup") {
      payload.selectionCriteria = {
        teamReadinessScore: teamScore,
        communityImpactScore: impactScore,
        prototypeMvpScore: mvpScore,
        technicalFeasibilityScore: techScore,
        sustainabilityAskScore: sustainScore,
      };
    }

    const res = await mutatePlatform("create_pitch", payload);
    setIsPublishing(false);
    if (res.ok) {
      notify("Pitch published to the live Alumni & Community Feed!");
      setTitle("");
      setSummary("");
      setFundingGoalInr("");
      setDemoUrl("");
      setTagsText("");
      setComposerOpen(false);
    }
  };

  const handleLike = async (pitchId: string) => {
    setBusyPitchAction(`like-${pitchId}`);
    await mutatePlatform("like_pitch", { pitchId });
    setBusyPitchAction(null);
  };

  const handleCommentSubmit = async (e: React.FormEvent, pitchId: string) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setBusyPitchAction(`comment-${pitchId}`);
    const res = await mutatePlatform("comment_pitch", { pitchId, text: commentText.trim() });
    setBusyPitchAction(null);
    if (res.ok) {
      setCommentText("");
    }
  };

  const handleSupportSubmit = async (e: React.FormEvent, pitchId: string) => {
    e.preventDefault();
    if (supportNote.trim().length < 4) {
      notify("Please add a brief note on how you would like to proceed.");
      return;
    }
    setBusyPitchAction(`support-${pitchId}`);
    const res = await mutatePlatform("support_pitch", {
      pitchId,
      actionType: supportActionType,
      amountInr: supportAmount.trim() ? Number(supportAmount) : undefined,
      note: supportNote.trim(),
    });
    setBusyPitchAction(null);
    if (res.ok) {
      notify("Support commitment recorded and author notified!");
      setSupportModalPitchId(null);
      setSupportNote("");
      setSupportAmount("");
    }
  };

  const handleAdminStatus = async (
    pitchId: string,
    selectionStatus: PitchPost["selectionStatus"]
  ) => {
    await mutatePlatform("admin_shortlist_pitch", { pitchId, selectionStatus });
    notify(`Updated selection status to ${selectionStatus}`);
  };

  return (
    <div className="space-y-8">
      {/* Header + Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
            <Rocket className="w-3.5 h-3.5 text-saffron" />
            Student, Freelancer &amp; Final-Year Startup Feed
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
            Community Pitch Feed &amp; Alumni Support
          </h2>
          <p className="text-xs sm:text-sm text-navy/75 mt-1 max-w-2xl">
            Pitch your product, freelance service, or final-year startup. Alumni and association officers can like,
            mentor, fund, or hire directly from your post.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {session ? (
            <>
              <button
                type="button"
                onClick={() => setComposerOpen((v) => !v)}
                className="btn-gold px-4 py-2.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {composerOpen ? "Close Pitch Composer" : "+ Post Product / Startup Pitch"}
              </button>
              <button
                type="button"
                disabled={demoSwitching !== null}
                onClick={() => void handleDemoPitchAuth("alumni")}
                className="btn-outline-navy px-3 py-2.5 rounded-lg text-xs cursor-pointer disabled:opacity-60"
              >
                {demoSwitching === "alumni" ? "Switching..." : "Demo: Alumni Supporter"}
              </button>
              <button
                type="button"
                disabled={demoSwitching !== null}
                onClick={() => void handleDemoPitchAuth("founder")}
                className="btn-outline-navy px-3 py-2.5 rounded-lg text-xs cursor-pointer disabled:opacity-60"
              >
                {demoSwitching === "founder" ? "Switching..." : "Demo: Student Founder"}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={demoSwitching !== null}
                onClick={() => void handleDemoPitchAuth("founder")}
                className="btn-gold px-3.5 py-2.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Rocket className="w-3.5 h-3.5" />
                {demoSwitching === "founder" ? "Signing in..." : "1-Click Demo: Student Founder"}
              </button>
              <button
                type="button"
                disabled={demoSwitching !== null}
                onClick={() => void handleDemoPitchAuth("alumni")}
                className="btn-navy px-3.5 py-2.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Handshake className="w-3.5 h-3.5" />
                {demoSwitching === "alumni" ? "Signing in..." : "1-Click Demo: Alumni Supporter"}
              </button>
              <Link
                href="/portal/member?tab=register"
                className="btn-outline-navy px-3.5 py-2.5 rounded-lg text-xs inline-flex items-center gap-1.5"
              >
                Sign In / Sign Up →
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Interactive Composer + Final-Year Startup Selection Rubric */}
      {composerOpen && session && (
        <form
          onSubmit={handlePublishPitch}
          className="card-ivory-elevated rounded-2xl p-6 space-y-5 border-t-4 border-t-saffron"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/12 pb-3">
            <div>
              <h3 className="font-editorial text-xl font-bold text-navy">Publish a Community Pitch</h3>
              <p className="text-xs text-navy/65">
                Posting as <strong>{session.kind === "member" ? session.fullName : session.actorName}</strong>
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={includeCriteria || category === "Final-Year Startup"}
                onChange={(e) => setIncludeCriteria(e.target.checked)}
                className="accent-navy"
              />
              Attach Final-Year Startup Selection Criteria Rubric
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase text-navy/70 mb-1">
                Product / Startup / Service Headline *
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., CampusNotes AI / Full-Stack Freelance MVP"
                className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-navy/70 mb-1">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PitchPost["category"])}
                className="w-full px-3 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy"
              >
                <option value="Final-Year Startup">Final-Year Startup</option>
                <option value="Product Pitch">Product Pitch</option>
                <option value="Freelance Service">Freelance Service</option>
                <option value="Research / Prototype">Research / Prototype</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-navy/70 mb-1">Your Role *</label>
              <select
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value as PitchPost["authorRole"])}
                className="w-full px-3 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy"
              >
                <option value="Final-Year Founder">Final-Year Founder</option>
                <option value="Student">Student</option>
                <option value="Freelancer">Freelancer</option>
                <option value="Alumni">Alumni</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-navy/70 mb-1">What Do You Seek? *</label>
              <select
                value={askType}
                onChange={(e) => setAskType(e.target.value as PitchPost["askType"])}
                className="w-full px-3 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy"
              >
                <option value="Mentorship">Mentorship</option>
                <option value="Seed Grant / Funding">Seed Grant / Funding</option>
                <option value="Hire / Freelance Order">Hire / Freelance Order</option>
                <option value="Beta Testers / Incubation">Beta Testers / Incubation</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-navy/70 mb-1">
                Target Support / Price (₹ optional)
              </label>
              <input
                type="number"
                min={0}
                value={fundingGoalInr}
                onChange={(e) => setFundingGoalInr(e.target.value)}
                placeholder="e.g., 25000"
                className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-navy/70 mb-1">
                Demo / Portfolio HTTPS URL
              </label>
              <input
                type="text"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-navy/70 mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Next.js, AI, Hardware"
                className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-navy/70 mb-1">
              Pitch Details, Problem Solved &amp; Milestones *
            </label>
            <textarea
              rows={3}
              required
              minLength={15}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Describe the problem you solve, prototype status, pricing/grant ask, and how alumni or the association can collaborate..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy"
            />
          </div>

          {(includeCriteria || category === "Final-Year Startup") && (
            <div className="rounded-xl bg-navy text-ivory p-5 border border-gold/45 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gold">
                    Final-Year Startup Selection Criteria (100-Point Association Rubric)
                  </span>
                  <h4 className="font-editorial text-base font-bold text-ivory">
                    Self-Evaluate Readiness for Incubation &amp; Alumni Backing
                  </h4>
                </div>
                <div className="px-3 py-1 rounded-full bg-gold text-navy text-xs font-bold">
                  Score: {totalStartupScore}/100 · {selectionTier}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                {[
                  { label: "Team & Final-Yr Fit (/20)", val: teamScore, max: 20, set: setTeamScore },
                  { label: "Community Impact (/25)", val: impactScore, max: 25, set: setImpactScore },
                  { label: "Working Prototype (/25)", val: mvpScore, max: 25, set: setMvpScore },
                  { label: "Tech Feasibility (/15)", val: techScore, max: 15, set: setTechScore },
                  { label: "Sustainability & Ask (/15)", val: sustainScore, max: 15, set: setSustainScore },
                ].map((c) => (
                  <div key={c.label} className="bg-ivory/10 rounded-lg p-3 space-y-1.5 border border-ivory/15">
                    <div className="flex justify-between font-semibold">
                      <span className="text-ivory/85">{c.label}</span>
                      <span className="text-gold">{c.val}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={c.max}
                      value={c.val}
                      onChange={(e) => c.set(Number(e.target.value))}
                      className="w-full accent-gold cursor-pointer"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="submit"
              disabled={isPublishing}
              className="btn-navy px-6 py-2.5 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-gold" />
              {isPublishing ? "Publishing..." : "Publish Pitch to Feed"}
            </button>
          </div>
        </form>
      )}

      {/* Feed Filter & Sort Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-ivory-soft border border-navy/12 rounded-xl p-3">
        <div className="flex flex-wrap gap-1.5">
          {["All", "Final-Year Startup", "Product Pitch", "Freelance Service", "Research / Prototype"].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                categoryFilter === cat ? "bg-navy text-gold shadow-sm" : "text-navy/75 hover:bg-ivory"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "latest" | "likes" | "score")}
          aria-label="Sort community pitches"
          className="px-3 py-1.5 rounded-lg bg-ivory border border-navy/15 text-xs font-semibold text-navy"
        >
          <option value="latest">Sort: Latest Posts</option>
          <option value="likes">Sort: Most Liked</option>
          <option value="score">Sort: Highest Startup Score</option>
        </select>
      </div>

      {/* LinkedIn-Style Vertical Post Feed */}
      {filteredPitches.length === 0 ? (
        <div className="card-ivory rounded-2xl p-8 text-center space-y-3 border-dashed border-2 border-navy/20">
          <Rocket className="w-8 h-8 text-saffron mx-auto" />
          <h3 className="font-editorial text-xl font-bold text-navy">
            No Pitches Published Yet — Launch the First One
          </h3>
          <p className="text-xs sm:text-sm text-navy/70 max-w-lg mx-auto">
            Students, freelancers, and final-year startup teams can post product prototypes, freelance services, or
            incubation pitches here for alumni and association backing.
          </p>
          {!session ? (
            <Link href="/portal/member?tab=register" className="btn-navy px-5 py-2.5 rounded-lg text-xs inline-block">
              Sign In / Create Student Account to Pitch
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="btn-gold px-5 py-2.5 rounded-lg text-xs cursor-pointer"
            >
              + Create First Pitch
            </button>
          )}
        </div>
      ) : (
        <div className="max-w-3xl mx-auto space-y-5">
          {filteredPitches.map((pitch) => {
            const initials = pitch.authorName
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")
              .toUpperCase();
            const isLiked =
              session &&
              pitch.likedByIds.includes(
                session.kind === "member" ? session.memberId : `admin:${session.actorName}`
              );
            const commentsOpen = openCommentsId === pitch.id;
            const supportOpen = supportModalPitchId === pitch.id;

            return (
              <article key={pitch.id} className="card-ivory card-3d rounded-2xl p-5 sm:p-6 space-y-4">
                {/* Post Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-navy text-gold font-editorial font-bold flex items-center justify-center text-sm shrink-0">
                      {initials || "EC"}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-sm sm:text-base text-navy">{pitch.authorName}</h3>
                        <span className="px-2 py-0.5 rounded-full badge-gold text-[10px] font-bold">
                          {pitch.authorRole}
                        </span>
                      </div>
                      <p className="text-xs text-navy/65">
                        {pitch.authorBatch} · Posted {pitch.createdAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-ivory-soft border border-navy/15 text-[11px] font-semibold text-navy">
                      {pitch.category}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        pitch.selectionStatus === "Supported" || pitch.selectionStatus === "Acquired / Hired"
                          ? "bg-laurel text-white"
                          : pitch.selectionStatus === "Shortlisted"
                          ? "bg-gold text-navy"
                          : "bg-navy/10 text-navy"
                      }`}
                    >
                      {pitch.selectionStatus}
                    </span>
                  </div>
                </div>

                {/* Pitch Body */}
                <div className="space-y-2.5">
                  <h4 className="font-editorial text-xl font-bold text-navy">{pitch.title}</h4>
                  <p className="text-sm text-navy/85 leading-relaxed">{pitch.summary}</p>

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ivory-soft border border-navy/12 font-semibold text-navy">
                      <Briefcase className="w-3.5 h-3.5 text-saffron" />
                      Seeking: {pitch.askType}
                    </span>
                    {typeof pitch.fundingGoalInr === "number" && pitch.fundingGoalInr > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ivory-soft border border-navy/12 font-bold text-navy">
                        Target: ₹{pitch.fundingGoalInr.toLocaleString("en-IN")}
                      </span>
                    )}
                    {pitch.demoUrl && (
                      <a
                        href={pitch.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy text-gold font-semibold hover:underline"
                      >
                        View Demo <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {/* Startup Selection Criteria Score Bar */}
                  {typeof pitch.startupScore === "number" && (
                    <div className="rounded-xl bg-ivory-soft border border-gold/45 p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold text-navy">
                        <span className="inline-flex items-center gap-1.5">
                          <Award className="w-4 h-4 text-saffron" />
                          Startup Selection Rubric Score
                        </span>
                        <span className="text-gold-deep">
                          {pitch.startupScore}/100 ({pitch.startupScore >= 70 ? "Incubation Ready" : "Mentorship Track"})
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-navy/10 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-navy via-sky to-gold"
                          style={{ width: `${Math.min(100, pitch.startupScore)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {pitch.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {pitch.tags.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded bg-ivory-soft border border-navy/10 text-[11px] text-navy/75"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Alumni / Association Support Commitments */}
                {pitch.endorsements.length > 0 && (
                  <div className="space-y-2 border-t border-navy/10 pt-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-laurel">
                      Alumni &amp; Association Backing ({pitch.endorsements.length})
                    </p>
                    {pitch.endorsements.map((end) => (
                      <div
                        key={end.id}
                        className="rounded-xl bg-ivory-soft border border-laurel/35 p-3 text-xs flex items-start justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-navy flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-laurel" />
                            {end.supporterName} ({end.supporterBatch}) · {end.actionType}
                          </p>
                          <p className="text-navy/80 mt-0.5">{end.note}</p>
                        </div>
                        {typeof end.amountInr === "number" && end.amountInr > 0 && (
                          <span className="font-bold text-laurel shrink-0">
                            ₹{end.amountInr.toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* LinkedIn-Style Engagement Action Bar */}
                <div className="border-t border-navy/10 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyPitchAction === `like-${pitch.id}`}
                      onClick={() => void handleLike(pitch.id)}
                      className={`px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isLiked
                          ? "bg-navy text-gold"
                          : "bg-ivory-soft text-navy hover:bg-navy/10"
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      Like ({pitch.likesCount})
                    </button>

                    <button
                      type="button"
                      onClick={() => setOpenCommentsId(commentsOpen ? null : pitch.id)}
                      className="px-3 py-1.5 rounded-lg bg-ivory-soft text-navy hover:bg-navy/10 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Comment ({pitch.comments.length})
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSupportModalPitchId(supportOpen ? null : pitch.id)}
                      className="btn-gold px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      Proceed / Support / Get It
                    </button>

                    {session?.kind === "admin" && pitch.selectionStatus === "Open" && (
                      <button
                        type="button"
                        onClick={() => void handleAdminStatus(pitch.id, "Shortlisted")}
                        className="btn-navy px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                      >
                        Shortlist
                      </button>
                    )}
                  </div>
                </div>

                {/* Alumni / Association Support Panel */}
                {supportOpen && (
                  <form
                    onSubmit={(e) => void handleSupportSubmit(e, pitch.id)}
                    className="rounded-xl bg-navy text-ivory p-4 space-y-3 border border-gold/50 text-xs"
                  >
                    <p className="font-bold text-gold">
                      Alumni &amp; Association Support Action for &ldquo;{pitch.title}&rdquo;
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select
                        value={supportActionType}
                        onChange={(e) =>
                          setSupportActionType(
                            e.target.value as "Support & Mentor" | "Fund / Sponsor" | "Get / Hire Product"
                          )
                        }
                        className="px-3 py-2 rounded-lg bg-ivory text-navy font-semibold"
                      >
                        <option value="Support & Mentor">Support &amp; Mentor Startup</option>
                        <option value="Fund / Sponsor">Fund / Sponsor Pitch</option>
                        <option value="Get / Hire Product">Get Product / Hire Freelancer</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={supportAmount}
                        onChange={(e) => setSupportAmount(e.target.value)}
                        placeholder="Optional Commitment / Order (₹)"
                        className="px-3 py-2 rounded-lg bg-ivory text-navy"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      minLength={4}
                      value={supportNote}
                      onChange={(e) => setSupportNote(e.target.value)}
                      placeholder="Write next steps (e.g. Call me for beta rollout / sponsoring MVP)"
                      className="w-full px-3 py-2 rounded-lg bg-ivory text-navy"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSupportModalPitchId(null)}
                        className="px-3 py-1.5 rounded-lg border border-ivory/30 text-ivory cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn-gold px-4 py-1.5 rounded-lg cursor-pointer">
                        Confirm &amp; Proceed
                      </button>
                    </div>
                  </form>
                )}

                {/* Inline Comments Thread */}
                {commentsOpen && (
                  <div className="border-t border-navy/10 pt-3 space-y-3">
                    {pitch.comments.map((c) => (
                      <div key={c.id} className="rounded-lg bg-ivory-soft px-3.5 py-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-navy">
                            {c.authorName} · <span className="font-normal text-navy/60">{c.authorRole}</span>
                          </span>
                          <span className="text-[10px] text-navy/50">{c.createdAt}</span>
                        </div>
                        <p className="text-navy/85 mt-1">{c.text}</p>
                      </div>
                    ))}
                    {session ? (
                      <form onSubmit={(e) => void handleCommentSubmit(e, pitch.id)} className="flex gap-2">
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Add feedback or ask a question..."
                          className="flex-1 px-3 py-2 rounded-lg bg-ivory-soft border border-navy/15 text-xs text-navy"
                        />
                        <button type="submit" className="btn-navy px-4 py-2 rounded-lg text-xs cursor-pointer">
                          Post
                        </button>
                      </form>
                    ) : (
                      <Link href="/portal/member" className="text-xs font-semibold text-navy underline">
                        Sign in to comment on pitches →
                      </Link>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
