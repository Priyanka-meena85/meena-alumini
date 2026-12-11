"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  MapPin,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  Award,
  Star,
  CalendarClock,
  Rocket,
  Building2,
  Handshake,
  CheckCircle2,
  X,
  Lock,
  Sparkles,
  ArrowRight,
  Phone,
  Mail,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { CommunityPitchFeed } from "@/components/CommunityPitchFeed";
import { ChaptersAndLeaderboard } from "@/components/ChaptersAndLeaderboard";
import { HelpDeskBoard } from "@/components/HelpDeskBoard";
import { UI_COPY } from "@/lib/i18n";
import { MemberProfessionGroup, MentorProfile } from "@/lib/types";

const PROFESSION_GROUPS: Array<"All" | MemberProfessionGroup> = [
  "All",
  "Engineer",
  "Government Officer",
  "Entrepreneur",
  "Teacher / Professor",
  "Doctor",
  "Corporate Professional",
  "Student",
];

const MENTOR_SPECIALIZATIONS: Array<"All" | MentorProfile["specialization"]> = [
  "All",
  "Software & Tech",
  "UPSC / RAS / Govt",
  "GATE & Core Engg",
  "Entrepreneurship",
  "Women in Tech",
];

const MSME_HIGHLIGHTS = [
  {
    title: "Udyam & Compliance Desk",
    detail: "Guidance on MSME registration, GST onboarding, and DPIIT startup recognition for alumni founders.",
  },
  {
    title: "State & iStart Grants",
    detail: "Advisory on Rajasthan iStart fellowships, seed capital pitch decks, and SIDBI credit linkages.",
  },
  {
    title: "Campus Talent Pipeline",
    detail: "Direct internship and apprenticeship matching with final-year ECA engineering undergraduates.",
  },
  {
    title: "Procurement & Mentorship",
    detail: "Peer introductions to established alumni industrialists, structural consultants, and tech leaders.",
  },
];

export default function CommunityPage() {
  const { db, activeMemberId, language, mutatePlatform, notify, session } = usePlatform();
  const ct = UI_COPY[language].pages.community;

  const activeMember = useMemo(
    () => db.members.find((m) => m.id === activeMemberId),
    [db.members, activeMemberId]
  );

  // Directory filters
  const [searchQuery, setSearchQuery] = useState("");
  const [professionFilter, setProfessionFilter] = useState<"All" | MemberProfessionGroup>("All");
  const [batchFilter, setBatchFilter] = useState<string>("All");
  const [locationFilter, setLocationFilter] = useState<string>("All");
  const [orgFilter, setOrgFilter] = useState("");
  const [directoryPage, setDirectoryPage] = useState(1);
  const DIRECTORY_PAGE_SIZE = 24;

  // Contact-request state (per member+field, local to this page session)
  const [contactRequests, setContactRequests] = useState<Record<string, boolean>>({});
  const [contactRequestBusy, setContactRequestBusy] = useState<Record<string, boolean>>({});

  const handleRequestContact = async (memberId: string, field: "phone" | "email") => {
    const key = `${memberId}:${field}`;
    if (contactRequests[key] || contactRequestBusy[key]) return;
    setContactRequestBusy((prev) => ({ ...prev, [key]: true }));
    const res = await mutatePlatform("request_contact_share", {
      targetMemberId: memberId,
      field,
      reason: "Alumni directory contact request",
    });
    setContactRequestBusy((prev) => ({ ...prev, [key]: false }));
    if (res.ok) {
      setContactRequests((prev) => ({ ...prev, [key]: true }));
      notify("Contact request sent.");
    }
  };

  const renderContactAction = (member: (typeof publicMembers)[number], field: "phone" | "email") => {
    if (!session) {
      return (
        <Link
          href="/portal/member"
          className="text-navy hover:text-gold-deep underline underline-offset-4 font-medium"
        >
          Sign in to request contact
        </Link>
      );
    }
    const isOwnCard = session.kind === "member" && session.memberId === member.id;
    if (isOwnCard) {
      return <span className="text-navy/55">Private · visible to you only</span>;
    }
    const key = `${member.id}:${field}`;
    if (contactRequests[key]) {
      return <span className="text-navy/55 font-medium">Request Sent</span>;
    }
    return (
      <button
        type="button"
        disabled={contactRequestBusy[key]}
        onClick={() => handleRequestContact(member.id, field)}
        className="text-gold-deep hover:text-navy underline underline-offset-4 font-semibold cursor-pointer disabled:opacity-60"
      >
        {contactRequestBusy[key] ? "Sending..." : field === "phone" ? "Request Phone" : "Request Email"}
      </button>
    );
  };

  // Mentorship filters & booking modal
  const [specializationFilter, setSpecializationFilter] = useState<"All" | MentorProfile["specialization"]>("All");
  const [bookingMentor, setBookingMentor] = useState<MentorProfile | null>(null);
  const [studentName, setStudentName] = useState("");
  const [topic, setTopic] = useState("");
  const [preferredSlot, setPreferredSlot] = useState("");
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [isBookingSubmitting, setIsBookingSubmitting] = useState(false);

  // Startup collaboration toggle state
  const [openCollabId, setOpenCollabId] = useState<string | null>(null);
  const [collabArea, setCollabArea] = useState("Internship / Talent");
  const [collabMessage, setCollabMessage] = useState("");
  const [requestedStartups, setRequestedStartups] = useState<Record<string, { area: string; message: string }>>({});

  // Privacy-compliant directory: only Approved & opted-in members appear publicly
  const publicMembers = useMemo(
    () => db.members.filter((m) => m.status === "Approved" && m.privacyPublicDirectory),
    [db.members]
  );

  const privateHiddenCount = db.members.length - publicMembers.length;

  const locationOptions = useMemo(() => {
    const locs = Array.from(new Set(publicMembers.map((m) => `${m.city}, ${m.state}`))).sort();
    return ["All", ...locs];
  }, [publicMembers]);

  const batchOptions = useMemo(() => {
    const batches = Array.from(new Set(publicMembers.map((m) => m.batchYear))).sort((a, b) => Number(b) - Number(a));
    return ["All", ...batches];
  }, [publicMembers]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const org = orgFilter.trim().toLowerCase();
    return publicMembers.filter((m) => {
      if (professionFilter !== "All" && m.professionGroup !== professionFilter) return false;
      if (batchFilter !== "All" && m.batchYear !== batchFilter) return false;
      if (locationFilter !== "All" && `${m.city}, ${m.state}` !== locationFilter) return false;
      if (org && !m.organization.toLowerCase().includes(org)) return false;
      if (!q) return true;
      const haystack = [
        m.id,
        m.fullName,
        m.organization,
        m.designation,
        m.department,
        m.batchYear,
        m.address || "",
        m.city,
        m.state,
        ...m.skills,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [publicMembers, professionFilter, batchFilter, locationFilter, orgFilter, searchQuery]);

  const totalDirectoryPages = Math.max(1, Math.ceil(filteredMembers.length / DIRECTORY_PAGE_SIZE));
  const safeDirectoryPage = Math.min(directoryPage, totalDirectoryPages);
  const paginatedMembers = useMemo(() => {
    const start = (safeDirectoryPage - 1) * DIRECTORY_PAGE_SIZE;
    return filteredMembers.slice(start, start + DIRECTORY_PAGE_SIZE);
  }, [filteredMembers, safeDirectoryPage]);

  const filteredMentors = useMemo(() => {
    if (specializationFilter === "All") return db.mentors;
    return db.mentors.filter((m) => m.specialization === specializationFilter);
  }, [db.mentors, specializationFilter]);

  const openBookModal = (mentor: MentorProfile) => {
    setBookingMentor(mentor);
    setStudentName(activeMember?.fullName ?? "");
    setPreferredSlot(mentor.slotsAvailable[0] ?? "Sat 11:00 AM");
    setTopic("");
    setBookingError(null);
  };

  const handleBookSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingMentor) return;

    if (studentName.trim().length < 2) {
      setBookingError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (topic.trim().length < 5) {
      setBookingError("Please describe your mentorship topic (at least 5 characters).");
      return;
    }
    if (!preferredSlot.trim()) {
      setBookingError("Please select an available slot.");
      return;
    }

    setBookingError(null);
    setIsBookingSubmitting(true);

    const res = await mutatePlatform("book_mentorship", {
      mentorId: bookingMentor.id,
      studentName: studentName.trim(),
      topic: topic.trim(),
      preferredSlot,
    });

    setIsBookingSubmitting(false);
    if (res.ok) {
      notify(`Mentorship session requested with ${bookingMentor.name} (${preferredSlot}).`);
      setBookingMentor(null);
    } else {
      setBookingError(res.error ?? "Unable to book mentorship session.");
    }
  };

  const handleToggleCollaboration = (startupId: string) => {
    if (requestedStartups[startupId]) {
      setRequestedStartups((prev) => {
        const next = { ...prev };
        delete next[startupId];
        return next;
      });
      notify("Collaboration request withdrawn.");
      return;
    }
    if (openCollabId === startupId) {
      setOpenCollabId(null);
    } else {
      setOpenCollabId(startupId);
      setCollabArea("Internship / Talent");
      setCollabMessage("");
    }
  };

  const handleSubmitCollaboration = (startupId: string, companyName: string) => {
    setRequestedStartups((prev) => ({
      ...prev,
      [startupId]: {
        area: collabArea,
        message: collabMessage.trim() || "Interested in exploring founder collaboration.",
      },
    }));
    setOpenCollabId(null);
    notify(`Collaboration request shared with ${companyName}.`);
  };

  return (
    <div className="bg-ivory text-navy">
      {/* Institutional Hero */}
      <section className="bg-navy hero-3d-grid text-ivory py-12 border-b-4 border-gold relative overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full badge-gold-on-navy text-[11px] font-bold uppercase tracking-[0.16em]">
                <Users className="w-3.5 h-3.5 text-gold" />
                {ct.badge}
              </span>
              <h1 className="font-editorial text-3xl sm:text-5xl font-bold mt-3 leading-tight">
                {ct.headline}
              </h1>
              <p className="text-sm sm:text-base text-ivory/80 mt-2.5">
                {ct.subtext}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="rounded-xl bg-navy-deep/85 border border-gold/40 px-4 py-3 text-center shadow-lg">
                <p className="font-editorial text-2xl font-bold text-gold">{publicMembers.length}</p>
                <p className="text-[10px] uppercase tracking-wider text-ivory/75 mt-0.5">Members</p>
              </div>
              <div className="rounded-xl bg-navy-deep/85 border border-gold/40 px-4 py-3 text-center shadow-lg">
                <p className="font-editorial text-2xl font-bold text-gold">{db.mentors.length}</p>
                <p className="text-[10px] uppercase tracking-wider text-ivory/75 mt-0.5">Mentors</p>
              </div>
              <div className="rounded-xl bg-navy-deep/85 border border-gold/40 px-4 py-3 text-center shadow-lg">
                <p className="font-editorial text-2xl font-bold text-gold">{db.startups.length}</p>
                <p className="text-[10px] uppercase tracking-wider text-ivory/75 mt-0.5">Ventures</p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#pitches" className="btn-gold px-4 py-2 rounded-md text-xs inline-flex items-center gap-1.5">
              {ct.ctaPitches}
            </a>
            <a href="#directory" className="btn-outline-ivory px-4 py-2 rounded-md text-xs inline-flex items-center gap-1.5">
              {ct.ctaDirectory}
            </a>
            <a href="#mentorship" className="btn-outline-ivory px-4 py-2 rounded-md text-xs inline-flex items-center gap-1.5">
              {ct.ctaMentors}
            </a>
            <a href="#startups" className="btn-outline-ivory px-4 py-2 rounded-md text-xs inline-flex items-center gap-1.5">
              Startup & MSME Showcase
            </a>
            <a href="#help-desk" className="btn-outline-ivory px-4 py-2 rounded-md text-xs inline-flex items-center gap-1.5">
              Help & Support Desk
            </a>
            <Link
              href="/portal/member"
              className="px-4 py-2 rounded-md text-xs font-semibold text-gold hover:underline underline-offset-4 inline-flex items-center gap-1"
            >
              Manage My Privacy Settings <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 0. LinkedIn-Style Community Pitch Feed & Final-Year Startup Selection */}
      <section id="pitches" className="py-12 bg-ivory-soft border-b border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <CommunityPitchFeed />
        </div>
      </section>

      {/* City Chapters & Batch-Wise Leaderboard */}
      <section className="py-10 bg-ivory border-b border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <ChaptersAndLeaderboard
            onSelectCity={(cityLabel) => {
              setLocationFilter(cityLabel);
              setDirectoryPage(1);
              document.getElementById("directory")?.scrollIntoView({ behavior: "smooth" });
            }}
          />
        </div>
      </section>

      {/* 1. Verified Member & Alumni Directory */}
      <section id="directory" className="py-14 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              SANGAM—2026 &amp; Association Directory
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
              Verified Member &amp; Alumni Directory ({publicMembers.length} Listed)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/portal/member?tab=register"
              className="btn-gold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
            >
              + Add Yourself / Member
            </Link>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-ivory-soft border border-navy/15 text-xs text-navy/80">
              <Lock className="w-3.5 h-3.5 text-gold-deep shrink-0" />
              <span>
                Contacts shielded publicly ({privateHiddenCount} private).
              </span>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="card-ivory-elevated rounded-2xl p-5 mb-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-navy/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDirectoryPage(1);
                }}
                placeholder="Search by name, organization, address, branch, batch, or ID..."
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy placeholder:text-navy/45 focus:outline-none focus:border-gold"
              />
            </div>

            <div className="md:col-span-2">
              <input
                type="text"
                value={orgFilter}
                onChange={(e) => {
                  setOrgFilter(e.target.value);
                  setDirectoryPage(1);
                }}
                placeholder="Company / Organization"
                aria-label="Filter by company or organization"
                className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy placeholder:text-navy/45 focus:outline-none focus:border-gold"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={batchFilter}
                onChange={(e) => {
                  setBatchFilter(e.target.value);
                  setDirectoryPage(1);
                }}
                aria-label="Filter by batch year"
                className="w-full px-3 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
              >
                {batchOptions.map((b) => (
                  <option key={b} value={b}>
                    {b === "All" ? "All Batches" : `Batch ${b}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={professionFilter}
                onChange={(e) => {
                  setProfessionFilter(e.target.value as "All" | MemberProfessionGroup);
                  setDirectoryPage(1);
                }}
                aria-label="Filter by profession group"
                className="w-full px-3 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
              >
                {PROFESSION_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group === "All" ? "All Professions" : group}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={locationFilter}
                onChange={(e) => {
                  setLocationFilter(e.target.value);
                  setDirectoryPage(1);
                }}
                aria-label="Filter by city and state"
                className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
              >
                {locationOptions.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc === "All" ? "All Cities & States" : loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-navy/70">
            <div className="flex flex-wrap gap-1.5">
              {PROFESSION_GROUPS.slice(0, 6).map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => {
                    setProfessionFilter(group);
                    setDirectoryPage(1);
                  }}
                  className={`px-3 py-1 rounded-full font-medium transition-colors cursor-pointer ${
                    professionFilter === group
                      ? "bg-navy text-ivory"
                      : "bg-ivory border border-navy/15 text-navy/75 hover:border-gold"
                  }`}
                >
                  {group}
                </button>
              ))}
            </div>
            <span className="font-semibold text-navy">
              Showing {paginatedMembers.length} of {filteredMembers.length} matching ({publicMembers.length} total)
            </span>
          </div>
        </div>

        {/* Directory Grid */}
        {filteredMembers.length === 0 ? (
          <div className="card-ivory rounded-2xl p-10 text-center">
            <p className="font-editorial text-lg font-bold text-navy">No matching public members found</p>
            <p className="text-sm text-navy/70 mt-1">
              Try clearing your search query or switching batch/profession/location filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setBatchFilter("All");
                setProfessionFilter("All");
                setLocationFilter("All");
                setOrgFilter("");
                setDirectoryPage(1);
              }}
              className="btn-outline-navy px-4 py-2 rounded-md text-xs mt-4 cursor-pointer"
            >
              Reset Directory Filters
            </button>
          </div>
        ) : (
          <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {paginatedMembers.map((member) => {
              const isVerified = member.status === "Approved";
              return (
                <article
                  key={member.id}
                  className="card-ivory card-3d rounded-2xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="px-2.5 py-0.5 rounded-full badge-gold text-[11px] font-semibold">
                        {member.professionGroup}
                      </span>
                      {isVerified && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-navy text-ivory text-[11px] font-semibold">
                          <ShieldCheck className="w-3.5 h-3.5 text-gold" />
                          Verified
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 mt-3">
                      {member.avatarDataUrl ? (
                        <img
                          src={member.avatarDataUrl}
                          alt={member.fullName}
                          className="w-11 h-11 rounded-xl object-cover border border-gold shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-navy/8 border border-navy/15 text-navy font-editorial font-bold text-sm flex items-center justify-center shrink-0">
                          {member.fullName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-editorial text-xl font-bold text-navy leading-snug truncate">
                          {member.fullName}
                        </h3>
                        <p className="text-xs font-semibold text-gold-deep mt-0.5 truncate">
                          {member.designation} · {member.organization}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs text-navy/75">
                      <p className="flex items-center gap-2">
                        <GraduationCap className="w-3.5 h-3.5 text-gold-deep shrink-0" />
                        <span>
                          Batch {member.batchYear} · {member.department}
                        </span>
                      </p>
                      <p className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-gold-deep shrink-0 mt-0.5" />
                        <span>
                          {member.address || `${member.city}, ${member.state}`}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Award className="w-3.5 h-3.5 text-gold-deep shrink-0" />
                        <span>
                          {member.category} · ID {member.id}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-gold-deep shrink-0" />
                        {member.phone === "Verified" ? (
                          renderContactAction(member, "phone")
                        ) : (
                          <span>{member.phone}</span>
                        )}
                      </p>
                      <p className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-gold-deep shrink-0" />
                        {member.email === "masked@ecameena.org" ? (
                          renderContactAction(member, "email")
                        ) : (
                          <span className="truncate">{member.email}</span>
                        )}
                      </p>
                    </div>

                    <p className="text-xs text-navy/70 mt-2.5 line-clamp-2">{member.bio}</p>

                    {member.skills.filter((s) => s !== "SANGAM-2026" && s !== "Alumni Directory").length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {member.skills
                          .filter((s) => s !== "SANGAM-2026" && s !== "Alumni Directory")
                          .slice(0, 3)
                          .map((skill) => (
                            <span
                              key={skill}
                              className="px-2 py-0.5 rounded bg-ivory-soft border border-navy/12 text-[10px] font-medium text-navy/85"
                            >
                              {skill}
                            </span>
                          ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-navy/10 flex items-center justify-between text-xs gap-2">
                    <Link
                      href={`/portal/member?member=${encodeURIComponent(member.id)}&edit=1`}
                      className="font-semibold text-navy hover:text-gold-deep underline underline-offset-4"
                    >
                      Edit / Update Profile
                    </Link>
                    {member.isMentor ? (
                      <a
                        href="#mentorship"
                        className="font-semibold text-navy hover:text-gold-deep inline-flex items-center gap-1 underline underline-offset-4"
                      >
                        Book Mentorship <ArrowRight className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-navy/55 font-medium">{member.qualification}</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          {totalDirectoryPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-navy/10 text-xs">
              <span className="text-navy/70 font-medium">
                Page {safeDirectoryPage} of {totalDirectoryPages} ({filteredMembers.length} members)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeDirectoryPage <= 1}
                  onClick={() => setDirectoryPage((p) => Math.max(1, p - 1))}
                  className="btn-outline-navy px-3 py-1.5 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safeDirectoryPage >= totalDirectoryPages}
                  onClick={() => setDirectoryPage((p) => Math.min(totalDirectoryPages, p + 1))}
                  className="btn-navy px-3 py-1.5 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
          </div>
        )}
      </section>

      {/* 2. 1-on-1 Mentorship & Expert Network */}
      <section id="mentorship" className="py-14 bg-ivory-soft border-y border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                Structured Alumni Guidance
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
                1-on-1 Mentorship & Expert Network
              </h2>
              <p className="text-sm text-navy/75 mt-1.5 max-w-2xl">
                Reserve focused 30-minute mentoring sessions with verified ECA alumni in engineering, civil services,
                GATE/PSU preparation, and entrepreneurship.
              </p>
            </div>
          </div>

          {/* Specialization Filter Pills */}
          <div className="flex flex-wrap gap-2 mb-7">
            {MENTOR_SPECIALIZATIONS.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setSpecializationFilter(spec)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  specializationFilter === spec
                    ? "bg-navy text-ivory border border-gold/50"
                    : "bg-ivory text-navy border border-navy/15 hover:border-gold"
                }`}
              >
                {spec}
              </button>
            ))}
          </div>

          {filteredMentors.length === 0 ? (
            <div className="card-ivory rounded-2xl p-8 text-center">
              <p className="font-editorial text-lg font-bold">No mentors listed in this specialization yet</p>
              <button
                type="button"
                onClick={() => setSpecializationFilter("All")}
                className="btn-outline-navy px-4 py-2 rounded-md text-xs mt-3 cursor-pointer"
              >
                View All Mentors
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredMentors.map((mentor) => (
                <div
                  key={mentor.id}
                  className="card-ivory rounded-2xl p-6 flex flex-col justify-between border border-navy/15 hover:border-gold transition-colors"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full badge-gold text-[11px] font-semibold">
                        {mentor.specialization}
                      </span>
                      <div className="inline-flex items-center gap-3 text-xs font-semibold text-navy">
                        <span className="inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-gold fill-gold" />
                          {mentor.rating.toFixed(1)}
                        </span>
                        <span className="text-navy/65">{mentor.sessionsCompleted} sessions</span>
                      </div>
                    </div>

                    <h3 className="font-editorial text-xl font-bold text-navy mt-3">{mentor.name}</h3>
                    <p className="text-xs font-semibold text-navy/75 mt-0.5">
                      {mentor.designation} · {mentor.organization}
                    </p>
                    <p className="text-xs text-gold-deep font-semibold mt-1">
                      {mentor.experienceYears}+ Years Experience · Member ID {mentor.memberId}
                    </p>

                    <div className="mt-4 pt-3 border-t border-navy/10">
                      <p className="text-[11px] uppercase tracking-wider font-bold text-navy/60 mb-2">
                        Available Weekly Slots
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {mentor.slotsAvailable.map((slot) => (
                          <span
                            key={slot}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-ivory-soft border border-navy/15 text-xs font-medium text-navy"
                          >
                            <CalendarClock className="w-3.5 h-3.5 text-gold-deep" />
                            {slot}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-navy/10 flex items-center justify-between gap-3">
                    <span className="text-xs text-navy/65">Zero fee · Verified Alumni Desk</span>
                    <button
                      type="button"
                      onClick={() => openBookModal(mentor)}
                      className="btn-navy px-4 py-2 rounded-md text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      Book Session
                      <ArrowRight className="w-3.5 h-3.5 text-gold" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Live Mentorship Bookings Tracker */}
          <div className="mt-10 card-ivory rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-editorial text-lg font-bold text-navy">Recent Mentorship Session Requests</h3>
                <p className="text-xs text-navy/70">
                  Live schedule queue synced with Association Mentorship Desk.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full badge-gold text-[11px] font-semibold">
                {db.mentorshipBookings.length} Active Records
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {db.mentorshipBookings.slice(0, 6).map((b) => (
                <div key={b.id} className="rounded-xl bg-ivory-soft border border-navy/12 p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-gold-deep">{b.id}</span>
                    <span className="px-2 py-0.5 rounded-full bg-navy text-ivory text-[10px] font-semibold">
                      {b.status}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-navy">{b.mentorName}</p>
                  <p className="text-xs text-navy/80 line-clamp-2">{b.topic}</p>
                  <p className="text-[11px] text-navy/65 pt-1">
                    Mentee: <strong className="text-navy">{b.studentName}</strong> · {b.preferredSlot}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2b. Peer-to-Peer Help & Support Desk */}
      <section id="help-desk" className="py-14 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
            Community-Powered Assistance
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
            Help &amp; Support Desk
          </h2>
          <p className="text-sm text-navy/75 mt-1.5 max-w-2xl">
            Post a request — relocation advice, a medical referral, mentorship, or anything else — and any alumnus
            can respond directly. This is separate from the formal Welfare Committee aid process.
          </p>
        </div>
        <HelpDeskBoard />
      </section>

      {/* 3. Entrepreneurship & Startup Showcase */}
      <section id="startups" className="py-14 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
            Founders & MSME Ecosystem
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
            Entrepreneurship & Startup Showcase
          </h2>
          <p className="text-sm text-navy/75 mt-1.5 max-w-2xl">
            Spotlighting alumni-founded startups and MSMEs creating rural impact, technical internships, and sustainable
            enterprise across India.
          </p>
        </div>

        {/* MSME Guidance Highlights */}
        <div className="card-navy rounded-2xl p-6 sm:p-8 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-ivory/15">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-gold" />
              <h3 className="font-editorial text-xl font-bold text-ivory">MSME & Founder Guidance Highlights</h3>
            </div>
            <span className="px-3 py-1 rounded-full badge-gold-on-navy text-[11px] font-semibold">
              Alumni Enterprise Cell
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {MSME_HIGHLIGHTS.map((item) => (
              <div key={item.title} className="rounded-xl bg-navy-deep/80 border border-gold/25 p-4">
                <h4 className="text-sm font-bold text-gold">{item.title}</h4>
                <p className="text-xs text-ivory/80 mt-1.5 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Startup Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {db.startups.map((startup) => {
            const existingRequest = requestedStartups[startup.id];
            const isFormOpen = openCollabId === startup.id;
            return (
              <div
                key={startup.id}
                className="card-ivory rounded-2xl p-6 border border-navy/15 flex flex-col justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full badge-gold text-[11px] font-semibold">
                      {startup.stage}
                    </span>
                    <span className="text-xs font-semibold text-navy/70 inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gold-deep" />
                      {startup.city}
                    </span>
                  </div>

                  <div className="flex items-start gap-3 mt-3">
                    <div className="w-10 h-10 rounded-lg bg-navy text-gold flex items-center justify-center shrink-0">
                      <Rocket className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-editorial text-xl font-bold text-navy">{startup.companyName}</h3>
                      <p className="text-xs text-navy/75 font-medium">
                        Founded by <strong className="text-navy">{startup.founderName}</strong> · Batch {startup.batch}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-ivory-soft border border-navy/12 text-navy font-medium">
                      <Building2 className="w-3.5 h-3.5 text-gold-deep" />
                      {startup.sector}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-gold/15 border border-gold/40 text-navy font-medium">
                      <Briefcase className="w-3.5 h-3.5 text-gold-deep" />
                      Open For: {startup.lookingFor}
                    </span>
                  </div>

                  <p className="text-sm text-navy/80 mt-4 leading-relaxed">{startup.summary}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-navy/12">
                  {existingRequest ? (
                    <div className="rounded-xl bg-gold/15 border border-gold/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-navy shrink-0 mt-0.5" />
                        <div className="text-xs text-navy">
                          <p className="font-bold">Collaboration Request Sent ({existingRequest.area})</p>
                          <p className="text-navy/75 mt-0.5">{existingRequest.message}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleCollaboration(startup.id)}
                        className="btn-outline-navy px-3 py-1.5 rounded-md text-xs shrink-0 cursor-pointer"
                      >
                        Cancel Request
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-navy/65">
                        Verified Alumni Enterprise · ID {startup.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleCollaboration(startup.id)}
                        className="btn-navy px-4 py-2 rounded-md text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Handshake className="w-3.5 h-3.5 text-gold" />
                        {isFormOpen ? "Close Request Form" : "Request Collaboration"}
                      </button>
                    </div>
                  )}

                  {isFormOpen && !existingRequest && (
                    <div className="mt-4 rounded-xl bg-ivory-soft border border-navy/15 p-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                            Collaboration Area
                          </label>
                          <select
                            value={collabArea}
                            onChange={(e) => setCollabArea(e.target.value)}
                            className="w-full px-3 py-2 rounded-md bg-ivory border border-navy/20 text-xs text-navy focus:outline-none focus:border-gold"
                          >
                            <option value="Internship / Talent">Internship / Talent</option>
                            <option value="MSME Partnership">MSME Partnership</option>
                            <option value="Technical Advisory">Technical Advisory</option>
                            <option value="Pilot / Vendor Connect">Pilot / Vendor Connect</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                            Brief Note
                          </label>
                          <input
                            type="text"
                            value={collabMessage}
                            onChange={(e) => setCollabMessage(e.target.value)}
                            placeholder="Share skills, proposal, or batch info..."
                            className="w-full px-3 py-2 rounded-md bg-ivory border border-navy/20 text-xs text-navy focus:outline-none focus:border-gold"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setOpenCollabId(null)}
                          className="btn-outline-navy px-3 py-1.5 rounded-md text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSubmitCollaboration(startup.id, startup.companyName)}
                          className="btn-gold px-4 py-1.5 rounded-md text-xs cursor-pointer"
                        >
                          Send Collaboration Request
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Book Mentorship Modal */}
      {bookingMentor && (
        <div
          className="fixed inset-0 z-50 bg-navy-deep/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-mentorship-title"
        >
          <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-ivory text-navy border-2 border-gold shadow-2xl">
            <div className="bg-navy text-ivory px-6 py-4 flex items-center justify-between border-b border-gold/40">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold">
                  1-on-1 Mentorship Booking
                </p>
                <h3 id="book-mentorship-title" className="font-editorial text-xl font-bold">
                  {bookingMentor.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBookingMentor(null)}
                className="p-1.5 rounded-md border border-ivory/25 text-ivory hover:border-gold cursor-pointer"
                aria-label="Close booking modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBookSession} className="p-6 space-y-4">
              <div className="rounded-lg bg-ivory-soft border border-navy/12 px-4 py-3 text-xs text-navy/80">
                <p className="font-semibold text-navy">
                  {bookingMentor.designation} · {bookingMentor.organization}
                </p>
                <p className="mt-0.5">Focus Track: {bookingMentor.specialization}</p>
              </div>

              {bookingError && (
                <div className="rounded-lg bg-gold/15 border border-gold px-3.5 py-2.5 text-xs font-semibold text-navy">
                  {bookingError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-navy mb-1.5">Student / Mentee Full Name</label>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/25 text-sm text-navy focus:outline-none focus:border-gold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy mb-1.5">Preferred Time Slot</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {bookingMentor.slotsAvailable.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setPreferredSlot(slot)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold border text-left transition-colors cursor-pointer ${
                        preferredSlot === slot
                          ? "bg-navy text-ivory border-gold"
                          : "bg-ivory-soft text-navy border-navy/15 hover:border-gold"
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-navy mb-1.5">
                  Session Topic & Questions (min. 5 characters)
                </label>
                <textarea
                  rows={3}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Resume review for PSU/Tech roles, GATE strategy, or RAS optional guidance..."
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/25 text-sm text-navy focus:outline-none focus:border-gold"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setBookingMentor(null)}
                  className="btn-outline-navy px-4 py-2.5 rounded-md text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBookingSubmitting}
                  className="btn-gold px-5 py-2.5 rounded-md text-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isBookingSubmitting ? "Submitting..." : "Confirm Booking Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
