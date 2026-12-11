"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  MapPin,
  Calendar,
  Clock,
  FileText,
  PlusCircle,
  QrCode,
  Newspaper,
  Award,
  CheckCircle2,
  X,
  ArrowRight,
  ExternalLink,
  Search,
  Sparkles,
  Share2,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { QrCodeMatrix } from "@/components/QrCodeMatrix";
import { CampusGallery } from "@/components/CampusGallery";
import { AssociationEvent, EventRegistration, JobOpportunity, NewsAchievement } from "@/lib/types";

const JOB_TYPES: Array<"All" | JobOpportunity["type"]> = [
  "All",
  "PSU / Govt",
  "Referral",
  "Remote",
  "Private",
  "Internship",
];

const NEWS_CATEGORIES: Array<"All" | NewsAchievement["category"]> = [
  "All",
  "Announcement",
  "Student Achievement",
  "Alumni Achievement",
  "Govt Notification",
  "Welfare Report",
];

interface ResumeTicket {
  id: string;
  applicantName: string;
  memberId: string;
  track: string;
  targetRole: string;
  notes: string;
  submittedAt: string;
}

export default function OpportunitiesPage() {
  const { db, activeMemberId, mutatePlatform, notify, session } = usePlatform();

  const activeMember = useMemo(
    () => db.members.find((m) => m.id === activeMemberId),
    [db.members, activeMemberId]
  );

  // Career board filters
  const [jobTypeFilter, setJobTypeFilter] = useState<"All" | JobOpportunity["type"]>("All");
  const [jobSearch, setJobSearch] = useState("");

  // Share a Referral / Opportunity form state
  const [showPostJobForm, setShowPostJobForm] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobOrg, setJobOrg] = useState("");
  const [jobType, setJobType] = useState<JobOpportunity["type"]>("Referral");
  const [jobLocation, setJobLocation] = useState("");
  const [jobExp, setJobExp] = useState<JobOpportunity["experience"]>("Fresher");
  const [jobPostedBy, setJobPostedBy] = useState("");
  const [jobDeadline, setJobDeadline] = useState("2027-02-15");
  const [jobSummary, setJobSummary] = useState("");
  const [jobError, setJobError] = useState<string | null>(null);
  const [isPostingJob, setIsPostingJob] = useState(false);
  const [expressingInterestJobId, setExpressingInterestJobId] = useState<string | null>(null);

  // Resume Review Drawer state
  const [resumeDrawerOpen, setResumeDrawerOpen] = useState(false);
  const [resumeTargetRole, setResumeTargetRole] = useState("");
  const [resumeApplicant, setResumeApplicant] = useState("");
  const [resumeMemberId, setResumeMemberId] = useState("");
  const [resumeTrack, setResumeTrack] = useState("Software & Tech");
  const [resumeNotes, setResumeNotes] = useState("");
  const [resumeTickets, setResumeTickets] = useState<ResumeTicket[]>([]);

  // Event registration & Digital QR Pass state
  const [selectedEvent, setSelectedEvent] = useState<AssociationEvent | null>(null);
  const [attendeeName, setAttendeeName] = useState("");
  const [attendeeMemberId, setAttendeeMemberId] = useState("");
  const [eventError, setEventError] = useState<string | null>(null);
  const [isRegisteringEvent, setIsRegisteringEvent] = useState(false);
  const [latestPass, setLatestPass] = useState<EventRegistration | null>(null);

  // News & Achievement submission state
  const [newsCategoryFilter, setNewsCategoryFilter] = useState<"All" | NewsAchievement["category"]>("All");
  const [achTitle, setAchTitle] = useState("");
  const [achCategory, setAchCategory] = useState<NewsAchievement["category"]>("Student Achievement");
  const [achAuthor, setAchAuthor] = useState("");
  const [achSummary, setAchSummary] = useState("");
  const [achError, setAchError] = useState<string | null>(null);
  const [isSubmittingAch, setIsSubmittingAch] = useState(false);

  const filteredJobs = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    return db.opportunities.filter((job) => {
      if (!job.isApproved) return false;
      if (jobTypeFilter !== "All" && job.type !== jobTypeFilter) return false;
      if (!q) return true;
      return `${job.title} ${job.organization} ${job.location} ${job.applySummary}`.toLowerCase().includes(q);
    });
  }, [db.opportunities, jobTypeFilter, jobSearch]);

  const publishedEvents = useMemo(
    () => db.events.filter((ev) => ev.isPublished),
    [db.events]
  );

  const memberPasses = useMemo(() => {
    const passes = db.eventRegistrations.filter((r) => r.memberId === activeMemberId);
    if (latestPass && !passes.some((p) => p.id === latestPass.id)) {
      return [latestPass, ...passes];
    }
    return passes;
  }, [db.eventRegistrations, activeMemberId, latestPass]);

  const filteredNews = useMemo(() => {
    if (newsCategoryFilter === "All") return db.news;
    return db.news.filter((n) => n.category === newsCategoryFilter);
  }, [db.news, newsCategoryFilter]);

  const openShareJobForm = () => {
    setJobPostedBy(activeMember?.fullName ?? "");
    setJobError(null);
    setShowPostJobForm((prev) => !prev);
  };

  const handlePostOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (jobTitle.trim().length < 3 || jobOrg.trim().length < 2 || jobLocation.trim().length < 2) {
      setJobError("Please complete Title, Organization, and Location fields.");
      return;
    }
    if (jobPostedBy.trim().length < 2 || jobSummary.trim().length < 8) {
      setJobError("Please provide your name and an application summary (at least 8 characters).");
      return;
    }
    setJobError(null);
    setIsPostingJob(true);

    const res = await mutatePlatform("post_opportunity", {
      title: jobTitle.trim(),
      organization: jobOrg.trim(),
      type: jobType,
      location: jobLocation.trim(),
      experience: jobExp,
      postedBy: jobPostedBy.trim(),
      ...(session?.kind === "member" ? { referrerMemberId: session.memberId } : {}),
      deadline: jobDeadline,
      applySummary: jobSummary.trim(),
    });

    setIsPostingJob(false);
    if (res.ok) {
      notify("Opportunity published to the Career & Referral Board.");
      setJobTitle("");
      setJobOrg("");
      setJobLocation("");
      setJobSummary("");
      setShowPostJobForm(false);
    } else {
      setJobError(res.error ?? "Failed to post opportunity.");
    }
  };

  const handleExpressInterest = async (jobId: string) => {
    setExpressingInterestJobId(jobId);
    const res = await mutatePlatform("express_job_interest", { jobId, message: "" });
    setExpressingInterestJobId(null);
    if (res.ok) {
      notify("Interest sent to the poster.");
    }
  };

  const handleShareEventWhatsApp = (ev: AssociationEvent) => {
    const text = `📅 ${ev.title}\n${ev.date} · ${ev.time}\n${ev.venue} (${ev.mode})\n${
      ev.description ? ev.description.slice(0, 120) : ""
    }\nVia GT ECA Meena Association.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  const openResumeDrawer = (targetRole?: string) => {
    setResumeApplicant(activeMember?.fullName ?? "");
    setResumeMemberId(activeMemberId);
    setResumeTargetRole(targetRole ?? "");
    setResumeNotes("");
    setResumeDrawerOpen(true);
  };

  const handleSubmitResumeReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (resumeApplicant.trim().length < 2 || resumeNotes.trim().length < 5) return;
    const ticket: ResumeTicket = {
      id: `RSM-${Date.now().toString().slice(-4)}`,
      applicantName: resumeApplicant.trim(),
      memberId: resumeMemberId.trim() || activeMemberId,
      track: resumeTrack,
      targetRole: resumeTargetRole.trim() || "General Placement / PSU Track",
      notes: resumeNotes.trim(),
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    setResumeTickets((prev) => [ticket, ...prev]);
    setResumeNotes("");
    notify(`Resume review ticket ${ticket.id} queued for alumni reviewer.`);
  };

  const openEventModal = (ev: AssociationEvent) => {
    setSelectedEvent(ev);
    setAttendeeName(activeMember?.fullName ?? "");
    setAttendeeMemberId(activeMemberId);
    setEventError(null);
  };

  const handleRegisterEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    if (attendeeName.trim().length < 2 || attendeeMemberId.trim().length < 2) {
      setEventError("Please enter valid attendee name and Member ID.");
      return;
    }
    setEventError(null);
    setIsRegisteringEvent(true);

    const res = await mutatePlatform("register_event", {
      eventId: selectedEvent.id,
      attendeeName: attendeeName.trim(),
      memberId: attendeeMemberId.trim(),
    });

    setIsRegisteringEvent(false);
    if (res.ok) {
      const reg = res.data?.registration as EventRegistration | undefined;
      if (reg) {
        setLatestPass(reg);
      }
      notify(`QR Event Pass generated for ${selectedEvent.title}.`);
      setSelectedEvent(null);
    } else {
      setEventError(res.error ?? "Could not complete registration.");
    }
  };

  const handleSubmitAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (achTitle.trim().length < 4) {
      setAchError("Please enter an achievement headline (at least 4 characters).");
      return;
    }
    if (achAuthor.trim().length < 2) {
      setAchError("Please enter the achiever or submitter name.");
      return;
    }
    if (achSummary.trim().length < 10) {
      setAchError("Please enter a concise summary (at least 10 characters).");
      return;
    }
    setAchError(null);
    setIsSubmittingAch(true);

    const res = await mutatePlatform("submit_achievement", {
      title: achTitle.trim(),
      category: achCategory,
      author: achAuthor.trim(),
      summary: achSummary.trim(),
    });

    setIsSubmittingAch(false);
    if (res.ok) {
      notify("Achievement submitted for Content Committee verification and published.");
      setAchTitle("");
      setAchAuthor("");
      setAchSummary("");
    } else {
      setAchError(res.error ?? "Could not submit achievement.");
    }
  };

  return (
    <div className="bg-ivory text-navy">
      {/* Hero Banner */}
      <section className="bg-navy hero-3d-grid text-ivory py-12 border-b-4 border-gold relative overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full badge-gold-on-navy text-[11px] font-bold uppercase tracking-[0.16em]">
            <Briefcase className="w-3.5 h-3.5 text-gold" />
            Careers, Events &amp; Recognition
          </span>
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold mt-3 leading-tight">
            Jobs, Conclaves &amp; Achievements
          </h1>
          <p className="text-sm sm:text-base text-ivory/80 max-w-xl mt-2.5">
            PSU alerts, alumni referrals, instant QR event passes, and community milestones.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#careers" className="btn-gold px-4 py-2 rounded-md text-xs">
              Career & PSU Board
            </a>
            <a href="#events" className="btn-outline-ivory px-4 py-2 rounded-md text-xs">
              Events & QR Passes
            </a>
            <a href="#news" className="btn-outline-ivory px-4 py-2 rounded-md text-xs">
              News & Achievements
            </a>
          </div>
        </div>
      </section>

      {/* 1. Career Development, Referrals & PSU Notifications */}
      <section id="careers" className="py-14 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              Placement & PSU Cell
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
              Career Development, Referrals & PSU Notifications
            </h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => openResumeDrawer()}
              className="btn-outline-navy px-4 py-2.5 rounded-md text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-gold-deep" />
              Request Resume Review
            </button>
            <button
              type="button"
              onClick={openShareJobForm}
              className="btn-navy px-4 py-2.5 rounded-md text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5 text-gold" />
              {showPostJobForm ? "Close Opportunity Form" : "Share a Referral / Opportunity"}
            </button>
          </div>
        </div>

        {/* Share Referral / Opportunity Form */}
        {showPostJobForm && (
          <form
            onSubmit={handlePostOpportunity}
            className="card-ivory-elevated rounded-2xl p-6 mb-8 space-y-4 border-2 border-gold/50"
          >
            <div className="flex items-center justify-between border-b border-navy/12 pb-3">
              <div>
                <h3 className="font-editorial text-xl font-bold text-navy">Share a Referral or PSU Notification</h3>
                <p className="text-xs text-navy/70">
                  Help ECA students and young alumni discover verified openings and referral tracks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPostJobForm(false)}
                className="p-1.5 rounded-md border border-navy/20 text-navy cursor-pointer"
                aria-label="Close form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {jobError && (
              <div className="rounded-lg bg-gold/15 border border-gold px-4 py-2.5 text-xs font-semibold text-navy">
                {jobError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-navy mb-1">Role / Notification Title</label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g., Graduate Engineer Trainee / SDE Intern"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy mb-1">Organization / PSU</label>
                <input
                  type="text"
                  value={jobOrg}
                  onChange={(e) => setJobOrg(e.target.value)}
                  placeholder="e.g., NTPC / FinCore Cloud"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy mb-1">Opportunity Type</label>
                <select
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value as JobOpportunity["type"])}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                >
                  <option value="Referral">Referral</option>
                  <option value="PSU / Govt">PSU / Govt</option>
                  <option value="Remote">Remote</option>
                  <option value="Private">Private</option>
                  <option value="Internship">Internship</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-navy mb-1">Location</label>
                <input
                  type="text"
                  value={jobLocation}
                  onChange={(e) => setJobLocation(e.target.value)}
                  placeholder="e.g., Jaipur / Remote"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy mb-1">Experience Level</label>
                <select
                  value={jobExp}
                  onChange={(e) => setJobExp(e.target.value as JobOpportunity["experience"])}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                >
                  <option value="Fresher">Fresher</option>
                  <option value="1-3 Years">1-3 Years</option>
                  <option value="3+ Years">3+ Years</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-navy mb-1">Posted By (Member Name)</label>
                <input
                  type="text"
                  value={jobPostedBy}
                  onChange={(e) => setJobPostedBy(e.target.value)}
                  placeholder="Your full name"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy mb-1">Application Deadline</label>
                <input
                  type="date"
                  value={jobDeadline}
                  onChange={(e) => setJobDeadline(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy mb-1">
                Eligibility & Application Summary
              </label>
              <textarea
                rows={2}
                value={jobSummary}
                onChange={(e) => setJobSummary(e.target.value)}
                placeholder="Share branch eligibility, GATE/tech requirements, and how students should apply..."
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowPostJobForm(false)}
                className="btn-outline-navy px-4 py-2 rounded-md text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPostingJob}
                className="btn-gold px-5 py-2 rounded-md text-xs cursor-pointer disabled:opacity-60"
              >
                {isPostingJob ? "Publishing..." : "Publish Opportunity"}
              </button>
            </div>
          </form>
        )}

        {/* Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {JOB_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setJobTypeFilter(type)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  jobTypeFilter === type
                    ? "bg-navy text-ivory"
                    : "bg-ivory-soft text-navy border border-navy/15 hover:border-gold"
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-navy/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={jobSearch}
              onChange={(e) => setJobSearch(e.target.value)}
              placeholder="Search role or organization..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-ivory-soft border border-navy/15 text-xs text-navy focus:outline-none focus:border-gold"
            />
          </div>
        </div>

        {/* Opportunities Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredJobs.map((job) => (
            <article
              key={job.id}
              className="card-ivory rounded-2xl p-6 flex flex-col justify-between hover:border-gold transition-colors"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full badge-gold text-[11px] font-semibold">
                      {job.type}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-ivory-soft border border-navy/15 text-[11px] font-semibold text-navy">
                      {job.experience}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-navy/65">Deadline: {job.deadline}</span>
                </div>

                <h3 className="font-editorial text-xl font-bold text-navy mt-3">{job.title}</h3>
                <p className="text-xs font-semibold text-gold-deep mt-0.5">{job.organization}</p>

                <div className="mt-3 flex flex-wrap gap-4 text-xs text-navy/75">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-gold-deep" />
                    {job.location}
                  </span>
                  <span>
                    Posted by <strong className="text-navy">{job.postedBy}</strong>
                    {job.referrerMemberId ? ` (${job.referrerMemberId})` : ""}
                  </span>
                </div>

                <p className="text-sm text-navy/80 mt-3 leading-relaxed">{job.applySummary}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-navy/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-navy/60">Ref ID: {job.id}</span>
                  {job.interests && job.interests.length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-ivory-soft border border-navy/15 text-[11px] font-semibold text-navy">
                      {job.interests.length} alumni interested
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {session?.kind === "member" ? (
                    job.interests?.some((i) => i.memberId === session.memberId) ? (
                      <span className="px-3.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 bg-ivory-soft border border-navy/15 text-navy/50">
                        <CheckCircle2 className="w-3.5 h-3.5 text-navy/40" />
                        Interest Sent
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleExpressInterest(job.id)}
                        disabled={expressingInterestJobId === job.id}
                        className="btn-outline-navy px-3.5 py-1.5 rounded-md text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {expressingInterestJobId === job.id ? "Sending..." : "I'm Interested"}
                      </button>
                    )
                  ) : (
                    <Link
                      href="/portal/member"
                      className="text-xs font-semibold text-gold-deep hover:underline underline-offset-4"
                    >
                      Sign in to express interest
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => openResumeDrawer(`${job.title} (${job.organization})`)}
                    className="btn-outline-navy px-3.5 py-1.5 rounded-md text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    Request Referral / Resume Review
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 2. Annual Events & QR Event Pass Registration */}
      <section id="events" className="py-14 bg-ivory-soft border-y border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="mb-8">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              Conclaves, Seminars & Drives
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
              Annual Events & QR Event Pass Registration
            </h2>
            <p className="text-sm text-navy/75 mt-1.5 max-w-2xl">
              Register for upcoming association meets, career guidance workshops, and welfare drives to receive an
              instant verifiable Digital Event Pass.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {publishedEvents.map((ev) => {
              const fillPct = Math.min(100, Math.round((ev.registrationsCount / Math.max(1, ev.capacity)) * 100));
              const alreadyRegistered = memberPasses.find((p) => p.eventId === ev.id);

              return (
                <div
                  key={ev.id}
                  className="card-ivory rounded-2xl p-6 flex flex-col justify-between border border-navy/15"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full badge-gold text-[11px] font-semibold">
                        {ev.category}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-navy text-ivory text-[11px] font-semibold">
                        {ev.mode}
                      </span>
                    </div>

                    <h3 className="font-editorial text-xl font-bold text-navy mt-3 leading-snug">{ev.title}</h3>

                    <div className="mt-3 space-y-1.5 text-xs text-navy/75">
                      <p className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-gold-deep shrink-0" />
                        <span>{ev.date}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-gold-deep shrink-0" />
                        <span>{ev.time}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-gold-deep shrink-0" />
                        <span>{ev.venue}</span>
                      </p>
                    </div>

                    <p className="text-xs text-navy/80 mt-3 leading-relaxed">{ev.description}</p>

                    {/* Capacity Progress Bar strictly in Navy/Gold */}
                    <div className="mt-5">
                      <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5">
                        <span className="text-navy/75">Seat Capacity</span>
                        <span className="text-navy">
                          {ev.registrationsCount} / {ev.capacity} ({fillPct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-navy/12 overflow-hidden border border-navy/10">
                        <div
                          className="h-full rounded-full bg-gold transition-all duration-300"
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-navy/10 flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={() => openEventModal(ev)}
                      className="flex-1 btn-navy py-2.5 px-4 rounded-md text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <QrCode className="w-4 h-4 text-gold" />
                      {alreadyRegistered ? "Register Another Seat" : "Register & Get QR Pass"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShareEventWhatsApp(ev)}
                      aria-label="Share on WhatsApp"
                      title="Share on WhatsApp"
                      className="btn-outline-navy py-2.5 px-3 rounded-md text-xs inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-gold-deep" />
                    </button>
                    <Link
                      href={`/events/${encodeURIComponent(ev.id)}`}
                      className="btn-outline-navy py-2.5 px-3.5 rounded-md text-xs inline-flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      Details <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Digital Event Passes Wallet */}
          {memberPasses.length > 0 && (
            <div className="mt-10">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="font-editorial text-xl font-bold text-navy">
                  Your Digital Event Passes ({memberPasses.length})
                </h3>
                <span className="text-xs text-navy/70">
                  Present the QR matrix at the venue check-in desk or verify online.
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {memberPasses.map((pass) => (
                  <div
                    key={pass.id}
                    className="rounded-2xl bg-navy text-ivory p-5 sm:p-6 border-2 border-gold shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5"
                  >
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full badge-gold-on-navy text-[10px] font-bold uppercase tracking-wider">
                          Official Event Pass
                        </span>
                        <span className="text-[11px] text-ivory/70">{pass.registeredAt}</span>
                      </div>
                      <h4 className="font-editorial text-lg font-bold text-ivory leading-snug">
                        {pass.eventTitle}
                      </h4>
                      <div className="text-xs text-ivory/80 space-y-0.5">
                        <p>
                          Attendee: <strong className="text-ivory">{pass.attendeeName}</strong>
                        </p>
                        <p>
                          Member ID: <strong className="text-gold">{pass.memberId}</strong>
                        </p>
                        <p>
                          Pass Code: <code className="text-gold font-mono">{pass.passCode}</code>
                        </p>
                      </div>
                      <div className="pt-1">
                        <Link
                          href={`/verify/${encodeURIComponent(pass.passCode)}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold hover:underline underline-offset-4"
                        >
                          Verify Pass Publicly <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>

                    <div className="flex flex-col items-center gap-1.5 shrink-0 bg-ivory p-2.5 rounded-xl border border-gold/60">
                      <QrCodeMatrix value={pass.passCode} size={96} />
                      <span className="text-[10px] font-bold text-navy tracking-wider">{pass.passCode}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. News, Announcements & Member Achievement Submission */}
      <section id="news" className="py-14 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* News Feed */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                Institutional Bulletin
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
                News, Notifications & Member Achievements
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {NEWS_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNewsCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    newsCategoryFilter === cat
                      ? "bg-navy text-ivory"
                      : "bg-ivory-soft text-navy border border-navy/15 hover:border-gold"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {filteredNews.map((item) => (
                <article key={item.id} className="card-ivory rounded-2xl p-6 border border-navy/15">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full badge-gold text-[11px] font-semibold">
                        {item.category}
                      </span>
                      {item.featured && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-navy text-ivory text-[10px] font-semibold">
                          <Sparkles className="w-3 h-3 text-gold" />
                          Featured
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-navy/60">{item.date}</span>
                  </div>

                  <h3 className="font-editorial text-xl font-bold text-navy mt-3">{item.title}</h3>
                  <p className="text-sm text-navy/80 mt-2 leading-relaxed">{item.summary}</p>
                  <p className="text-xs font-semibold text-gold-deep mt-3 inline-flex items-center gap-1.5">
                    <Newspaper className="w-3.5 h-3.5" />
                    By {item.author}
                  </p>
                </article>
              ))}
            </div>
          </div>

          {/* Submit Achievement Form */}
          <div className="lg:col-span-5">
            <div className="card-ivory-elevated rounded-2xl p-6 sm:p-7 border border-gold/45 sticky top-24">
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-9 h-9 rounded-lg bg-navy text-gold flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold-deep">
                    Content Verification Desk
                  </span>
                  <h3 className="font-editorial text-xl font-bold text-navy">Submit Achievement</h3>
                </div>
              </div>
              <p className="text-xs text-navy/75 mb-5">
                Share competitive exam selections, patents, academic honours, or campus milestones for community
                recognition.
              </p>

              <form onSubmit={handleSubmitAchievement} className="space-y-4">
                {achError && (
                  <div className="rounded-lg bg-gold/15 border border-gold px-3.5 py-2 text-xs font-semibold text-navy">
                    {achError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-navy mb-1">Achievement Headline</label>
                  <input
                    type="text"
                    value={achTitle}
                    onChange={(e) => setAchTitle(e.target.value)}
                    placeholder="e.g., Secured AIR 142 in GATE CS 2026"
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy mb-1">Category</label>
                  <select
                    value={achCategory}
                    onChange={(e) => setAchCategory(e.target.value as NewsAchievement["category"])}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                  >
                    <option value="Student Achievement">Student Achievement</option>
                    <option value="Alumni Achievement">Alumni Achievement</option>
                    <option value="Announcement">Announcement</option>
                    <option value="Govt Notification">Govt Notification</option>
                    <option value="Welfare Report">Welfare Report</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy mb-1">Achiever / Submitter Name</label>
                  <input
                    type="text"
                    value={achAuthor}
                    onChange={(e) => setAchAuthor(e.target.value)}
                    placeholder="e.g., Rohitash Meena (2027 CSE)"
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy mb-1">Details & Verification Reference</label>
                  <textarea
                    rows={3}
                    value={achSummary}
                    onChange={(e) => setAchSummary(e.target.value)}
                    placeholder="Summarize the milestone, batch year, and examination/award details..."
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAch}
                  className="w-full btn-gold py-2.5 px-4 rounded-md text-xs cursor-pointer disabled:opacity-60"
                >
                  {isSubmittingAch ? "Submitting..." : "Submit Achievement for Verification"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <section id="gallery" className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <CampusGallery />
      </section>

      {/* Event Registration Modal */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 bg-navy-deep/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-reg-title"
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-ivory text-navy border-2 border-gold shadow-2xl">
            <div className="bg-navy text-ivory px-6 py-4 flex items-center justify-between border-b border-gold/40">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold">QR Pass Registration</p>
                <h3 id="event-reg-title" className="font-editorial text-lg font-bold leading-snug">
                  {selectedEvent.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="p-1.5 rounded-md border border-ivory/25 text-ivory hover:border-gold cursor-pointer"
                aria-label="Close registration modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterEvent} className="p-6 space-y-4">
              <div className="rounded-lg bg-ivory-soft border border-navy/12 px-4 py-3 text-xs text-navy/80 space-y-1">
                <p className="font-semibold text-navy">
                  {selectedEvent.date} · {selectedEvent.time}
                </p>
                <p>{selectedEvent.venue}</p>
              </div>

              {eventError && (
                <div className="rounded-lg bg-gold/15 border border-gold px-3.5 py-2 text-xs font-semibold text-navy">
                  {eventError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-navy mb-1">Attendee Full Name</label>
                <input
                  type="text"
                  value={attendeeName}
                  onChange={(e) => setAttendeeName(e.target.value)}
                  placeholder="Enter full name"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/25 text-sm text-navy focus:outline-none focus:border-gold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy mb-1">Association Member ID</label>
                <input
                  type="text"
                  value={attendeeMemberId}
                  onChange={(e) => setAttendeeMemberId(e.target.value)}
                  placeholder="e.g., SGM-2022-0449"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/25 text-sm text-navy focus:outline-none focus:border-gold"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="btn-outline-navy px-4 py-2 rounded-md text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRegisteringEvent}
                  className="btn-gold px-5 py-2 rounded-md text-xs cursor-pointer disabled:opacity-60"
                >
                  {isRegisteringEvent ? "Generating Pass..." : "Confirm & Generate QR Pass"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resume Review Slide-Over Drawer */}
      {resumeDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-navy-deep/70 backdrop-blur-xs">
          <div className="w-full max-w-md bg-ivory text-navy h-full border-l-2 border-gold shadow-2xl flex flex-col">
            <div className="bg-navy text-ivory px-6 py-5 flex items-center justify-between border-b border-gold/40">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold">
                  Alumni Career Desk
                </p>
                <h3 className="font-editorial text-xl font-bold">Resume & Referral Review</h3>
              </div>
              <button
                type="button"
                onClick={() => setResumeDrawerOpen(false)}
                className="p-1.5 rounded-md border border-ivory/25 text-ivory hover:border-gold cursor-pointer"
                aria-label="Close resume drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              <form onSubmit={handleSubmitResumeReview} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">Applicant Name</label>
                  <input
                    type="text"
                    value={resumeApplicant}
                    onChange={(e) => setResumeApplicant(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-navy mb-1">Member ID</label>
                    <input
                      type="text"
                      value={resumeMemberId}
                      onChange={(e) => setResumeMemberId(e.target.value)}
                      required
                      className="w-full px-3 py-2.5 rounded-lg bg-ivory-soft border border-navy/20 text-xs text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-navy mb-1">Review Track</label>
                    <select
                      value={resumeTrack}
                      onChange={(e) => setResumeTrack(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg bg-ivory-soft border border-navy/20 text-xs text-navy focus:outline-none focus:border-gold"
                    >
                      <option value="Software & Tech">Software & Tech</option>
                      <option value="PSU / GATE">PSU / GATE</option>
                      <option value="RAS / UPSC">RAS / UPSC</option>
                      <option value="Core Engineering">Core Engineering</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy mb-1">Target Role / Organization</label>
                  <input
                    type="text"
                    value={resumeTargetRole}
                    onChange={(e) => setResumeTargetRole(e.target.value)}
                    placeholder="e.g., SDE Intern at FinCore Cloud"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Resume Drive Link & Key Highlights
                  </label>
                  <textarea
                    rows={3}
                    value={resumeNotes}
                    onChange={(e) => setResumeNotes(e.target.value)}
                    placeholder="Paste portfolio/resume link and list key skills or questions..."
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                  />
                </div>

                <button type="submit" className="w-full btn-gold py-2.5 rounded-md text-xs cursor-pointer">
                  Submit Resume for Alumni Feedback
                </button>
              </form>

              {resumeTickets.length > 0 && (
                <div className="pt-4 border-t border-navy/15 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-gold-deep">
                    Submitted Review Tickets
                  </p>
                  {resumeTickets.map((t) => (
                    <div key={t.id} className="rounded-xl bg-ivory-soft border border-gold/45 p-4 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-navy inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-gold-deep" />
                          {t.id}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-navy text-ivory text-[10px] font-semibold">
                          Queued
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-navy">{t.targetRole}</p>
                      <p className="text-[11px] text-navy/75">
                        {t.track} · {t.submittedAt}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
