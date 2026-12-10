"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  Compass,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Users,
  CheckCircle2,
  Building2,
  Landmark,
  RotateCw,
  Search,
  UserPlus,
  Trophy,
  ChevronDown,
  HelpCircle,
  Star,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { UI_COPY } from "@/lib/i18n";
import { QrCodeMatrix } from "@/components/QrCodeMatrix";
import { EcaLogo } from "@/components/EcaLogo";
import { Tilt3DCard } from "@/components/Tilt3DCard";

type PillarKey = "education" | "welfare" | "careers";
type ProgramTab = "scholarships" | "events";
type LeaderKey = "president" | "secretary";
type RecognitionTab = "pitches" | "achievements" | "mentors" | "ventures";

type FaqCategory = "All" | "Directory" | "Grants & Aid" | "Trust & Audit";

interface FaqItem {
  category: Exclude<FaqCategory, "All">;
  question: string;
  answer: string;
  actionLabel: string;
  actionHref: string;
}

const HOME_FAQS: FaqItem[] = [
  {
    category: "Directory",
    question: "Who can join GT ECA Meena Educational & Welfare Association?",
    answer:
      "All alumni from Batches 1998–2025, current engineering students, educators, officers, entrepreneurs, and community well-wishers connected with the association can register as Student, Alumni, Life, or Patron Members.",
    actionLabel: "Register Now",
    actionHref: "/portal/member?tab=register",
  },
  {
    category: "Directory",
    question: "How do I add myself or update my details in the SANGAM—2026 directory?",
    answer:
      "Use Add / Edit Profile to register in under two minutes with your mobile or email—your profile activates immediately. Existing SANGAM—2026 members can click Edit / Update Profile on any directory card and sign in with their Name, ID, Phone, or Email and OTP 2026.",
    actionLabel: "Add / Edit Profile",
    actionHref: "/portal/member?tab=register",
  },
  {
    category: "Grants & Aid",
    question: "How do scholarships and confidential welfare aid applications work?",
    answer:
      "Run the Smart Eligibility Finder in the Education Hub to match Merit, Need-Based, and Girls STEM fellowships, or submit a private exam fee, hostel, or laptop assistance request in the Student Welfare portal with instant tracking codes.",
    actionLabel: "Open Scholarship Finder",
    actionHref: "/education#eligibility-finder",
  },
  {
    category: "Trust & Audit",
    question: "How can I verify a Member ID card, Scholarship certificate, or Donation receipt?",
    answer:
      "Every approved member card, event pass, scholarship receipt, and donation receipt includes a unique verification code. Flip the hero Digital Card or visit /verify and enter any ID (such as SGM-2022-0449 or SGM-1998-0001) for instant validation.",
    actionLabel: "Verify ID or Receipt",
    actionHref: "/verify",
  },
  {
    category: "Trust & Audit",
    question: "How are community donations tracked and audited?",
    answer:
      "100% of contributions are allocated across five dedicated funds—Scholarship, Student Emergency, Girls Empowerment, Education Development, and General Welfare—with live collection vs. utilization totals and public receipts on the Donate & Audit page.",
    actionLabel: "View Live Fund Audit",
    actionHref: "/donate",
  },
];

export default function HomePage() {
  const router = useRouter();
  const { db, language } = usePlatform();
  const t = UI_COPY[language];

  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [quickVerifyId, setQuickVerifyId] = useState("");
  const [activePillar, setActivePillar] = useState<PillarKey>("education");
  const [recognitionTab, setRecognitionTab] = useState<RecognitionTab>("pitches");
  const [programTab, setProgramTab] = useState<ProgramTab>("scholarships");
  const [activeLeader, setActiveLeader] = useState<LeaderKey>("president");
  const [faqCategory, setFaqCategory] = useState<FaqCategory>("All");
  const [openFaqQuestion, setOpenFaqQuestion] = useState<string | null>(HOME_FAQS[0].question);

  const visibleFaqs =
    faqCategory === "All" ? HOME_FAQS : HOME_FAQS.filter((f) => f.category === faqCategory);

  const totalCollected = db.fundSummaries.reduce((acc, f) => acc + f.collectedInr, 0);
  const approvedMembers = db.members.filter((m) => m.status === "Approved").length;
  const totalSessions = db.mentors.reduce((s, m) => s + m.sessionsCompleted, 0);
  const featuredMember =
    db.members.find((m) => m.id === "SGM-2022-0449") ??
    db.members.find(
      (m) => m.fullName.toLowerCase() === "priyanka meena" && m.batchYear === "2022"
    );
  const cardMemberId = featuredMember?.id || "SGM-2022-0449";
  const cardMemberName = featuredMember?.fullName || "Priyanka Meena";
  const cardMemberBatch = `${featuredMember?.degree || "B.Tech"} ${
    featuredMember?.department || "CSE"
  } · Batch ${featuredMember?.admissionYear || "2022"}–${(
    featuredMember?.passingYear || "2026"
  ).slice(-2)} · ${featuredMember?.address || featuredMember?.city || "Uniara, Tonk"}`;

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  const pillars: Record<
    PillarKey,
    {
      title: string;
      tagline: string;
      metricLabel: string;
      metricValue: string;
      points: string[];
      href: string;
      cta: string;
    }
  > = {
    education: {
      title: "Education & Scholarships",
      tagline: "Merit fellowships, smart eligibility matching, and GATE / UPSC / RAS study hubs.",
      metricLabel: "Active Grant Programs",
      metricValue: `${db.scholarships.length} Schemes`,
      points: ["Instant eligibility checker", "Digital application & receipts", "GATE & RAS test prep"],
      href: "/education",
      cta: "Open Scholarship Finder",
    },
    welfare: {
      title: "Student & Social Welfare",
      tagline: "Confidential exam fee relief, hostel support, laptop grants, and emergency blood network.",
      metricLabel: "Audited Welfare Corpus",
      metricValue: `₹${(totalCollected / 100000).toFixed(1)}L+`,
      points: ["Exam & hostel fee relief", "Women Empowerment Wing", "24x7 Blood Donor directory"],
      href: "/welfare",
      cta: "Open Welfare Desk",
    },
    careers: {
      title: "SANGAM Alumni & Careers",
      tagline: "Verified directory across Batches 1998–2025, 1-on-1 mentorship, and PSU/tech referrals.",
      metricLabel: "Verified Alumni & Scholars",
      metricValue: `${approvedMembers}+ Members`,
      points: ["All SANGAM—2026 batches", "1-on-1 RAS & PSU mentors", "Self-service profile editor"],
      href: "/community",
      cta: "Explore SANGAM Directory",
    },
  };

  const leaders: Record<
    LeaderKey,
    { initials: string; name: string; role: string; quote: string }
  > = {
    president: {
      initials: "PD",
      name: "President & Advisory Desk",
      role: "GT ECA Meena Educational & Welfare Association",
      quote:
        "No deserving scholar within our community should pause their education for lack of exam fees, mentorship, or timely guidance.",
    },
    secretary: {
      initials: "GS",
      name: "General Secretary Desk",
      role: "SANGAM—2026 Alumni & Operations Coordination",
      quote:
        "Uniting alumni across PSUs, civil services, technology, and entrepreneurship with QR-verified IDs, startup backing, and open fund accountability.",
    },
  };

  const handleQuickVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickVerifyId.trim() || cardMemberId;
    router.push(`/verify/${encodeURIComponent(cleaned)}`);
  };

  const activePillarData = pillars[activePillar];
  const activeLeaderData = leaders[activeLeader];

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* 1. 3D Perspective Institutional Hero */}
      <section className="relative bg-navy hero-3d-grid text-ivory overflow-hidden border-b-4 border-gold">
        <div className="pointer-events-none absolute -right-20 top-1/2 -translate-y-1/2 opacity-[0.07] hidden lg:block animate-float-3d">
          <EcaLogo size={420} alt="" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full badge-gold-on-navy text-xs font-semibold tracking-[0.16em] uppercase">
                <Sparkles className="w-3.5 h-3.5 text-gold" />
                <span>{t.hero.eyebrow} · SANGAM—2026</span>
              </div>

              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.3rem] font-bold leading-[1.12] tracking-tight text-ivory">
                {t.hero.headline}
              </h1>

              <p className="text-sm sm:text-base text-ivory/80 leading-relaxed max-w-xl line-clamp-2">
                {t.hero.subtext}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  href="/education"
                  className="btn-gold px-6 py-3 rounded-lg text-sm inline-flex items-center gap-2"
                >
                  {t.hero.ctaPrimary}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/portal/member?tab=register"
                  className="btn-outline-ivory px-5 py-3 rounded-lg text-sm inline-flex items-center gap-2"
                >
                  <UserPlus className="w-4 h-4 text-gold" />
                  Add / Edit Profile
                </Link>
                <Link
                  href="/donate"
                  className="px-3.5 py-2.5 text-sm font-semibold text-gold hover:underline underline-offset-4 inline-flex items-center gap-1"
                >
                  {t.hero.ctaDonate} →
                </Link>
              </div>

              {/* 3 Interactive Portal Access Cards */}
              <div className="pt-5 border-t border-ivory/15 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {[
                  { href: "/education", tag: "Students", desc: "Grants, Aid & Prep" },
                  { href: "/community", tag: "SANGAM Directory", desc: `${approvedMembers} Profiles · 1998–2025` },
                  { href: "/portal/admin", tag: "Admin ERP", desc: "11-Role RBAC & Audit" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group p-3.5 rounded-xl bg-ivory/[0.06] border border-ivory/15 hover:border-gold/70 hover:-translate-y-1 transition-all duration-200 shadow-sm hover:shadow-lg"
                  >
                    <p className="text-xs font-bold text-gold uppercase tracking-wider flex items-center justify-between">
                      {item.tag}
                      <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all" />
                    </p>
                    <p className="text-xs text-ivory/80 mt-1">{item.desc}</p>
                  </Link>
                ))}
              </div>
            </div>

            {/* Right Column: Interactive 3D Tilt + Click-to-Flip Smart Member Card */}
            <div className="lg:col-span-5 relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-saffron/25 via-gold/25 to-sky/25 blur-2xl opacity-80"
              />
              <Tilt3DCard maxTilt={7} className="rounded-2xl relative">
                <div className="perspective-1200">
                  <div
                    className={`relative transition-transform duration-500 preserve-3d min-h-[340px] ${
                      isCardFlipped ? "rotate-y-180" : ""
                    }`}
                  >
                    {/* FRONT SIDE */}
                    <div className="backface-hidden rounded-2xl bg-ivory text-navy p-6 border-2 border-gold shadow-2xl space-y-4">
                      <div className="flex items-center justify-between border-b border-navy/12 pb-3.5">
                        <div className="flex items-center gap-3">
                          <EcaLogo size={40} />
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold-deep">
                              3D Smart QR ID
                            </span>
                            <h2 className="font-editorial text-lg font-bold text-navy">
                              Digital Member Card
                            </h2>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsCardFlipped(true)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full badge-gold text-[11px] font-semibold cursor-pointer hover:bg-gold hover:text-navy transition-colors"
                        >
                          <RotateCw className="w-3 h-3" />
                          Flip Card
                        </button>
                      </div>

                      <div className="card-navy rounded-xl p-4 flex items-center justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <p className="text-[10px] uppercase tracking-[0.18em] text-gold font-semibold">
                            GT ECA Meena Association
                          </p>
                          <p className="font-editorial text-lg font-bold truncate">{cardMemberName}</p>
                          <p className="text-xs text-ivory/80 truncate">{cardMemberBatch}</p>
                          <p className="text-xs font-mono text-gold pt-0.5">ID: {cardMemberId}</p>
                        </div>
                        <QrCodeMatrix value={cardMemberId} size={78} inverted />
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-3 rounded-lg bg-ivory-soft border border-navy/10">
                          <p className="text-navy/65">Scholarships</p>
                          <p className="text-base font-bold text-navy mt-0.5">{db.scholarships.length} Active</p>
                        </div>
                        <div className="p-3 rounded-lg bg-ivory-soft border border-navy/10">
                          <p className="text-navy/65">Verified Corpus</p>
                          <p className="text-base font-bold text-navy mt-0.5">
                            ₹{(totalCollected / 100000).toFixed(1)}L+
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 text-xs">
                        <Link
                          href={`/portal/member?member=${encodeURIComponent(cardMemberId)}&edit=1`}
                          className="font-semibold text-navy hover:text-gold-deep underline underline-offset-4"
                        >
                          Edit / Member Portal →
                        </Link>
                        <Link
                          href={`/verify/${encodeURIComponent(cardMemberId)}`}
                          className="font-semibold text-navy/75 hover:text-navy"
                        >
                          Verify QR Pass
                        </Link>
                      </div>
                    </div>

                    {/* BACK SIDE (3D FLIPPED) */}
                    <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-2xl card-navy p-6 border-2 border-gold shadow-2xl flex flex-col justify-between">
                      <div className="flex items-center justify-between border-b border-ivory/15 pb-3.5">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold">
                            SANGAM—2026 Live Ledger
                          </span>
                          <h2 className="font-editorial text-lg font-bold text-ivory">
                            Instant Verification &amp; Stats
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsCardFlipped(false)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gold text-navy text-[11px] font-bold cursor-pointer"
                        >
                          <RotateCw className="w-3 h-3" />
                          Front
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-3 rounded-lg bg-ivory/10 border border-gold/30">
                          <p className="text-ivory/70">Directory Batches</p>
                          <p className="text-lg font-bold text-gold">1998 – 2025</p>
                        </div>
                        <div className="p-3 rounded-lg bg-ivory/10 border border-gold/30">
                          <p className="text-ivory/70">Active Profiles</p>
                          <p className="text-lg font-bold text-gold">{approvedMembers}</p>
                        </div>
                      </div>

                      <form onSubmit={handleQuickVerify} className="space-y-2">
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-gold">
                          Quick QR / Member ID Lookup
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={quickVerifyId}
                            onChange={(e) => setQuickVerifyId(e.target.value)}
                            placeholder="e.g. SGM-1998-0001"
                            className="flex-1 px-3 py-2 rounded-lg bg-ivory text-navy text-xs placeholder:text-navy/45 focus:outline-none"
                          />
                          <button type="submit" className="btn-gold px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer">
                            <Search className="w-3.5 h-3.5" />
                            Check
                          </button>
                        </div>
                      </form>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <Link href="/community" className="text-gold hover:underline">
                          Browse All Members →
                        </Link>
                        <Link href="/portal/member?tab=register" className="text-ivory/85 hover:text-gold">
                          + Join Directory
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </Tilt3DCard>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive 3D KPI Strip */}
      <section className="bg-ivory-soft border-b border-navy/12 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Tilt3DCard maxTilt={6} className="card-ivory card-3d rounded-xl p-4 sm:p-5 border-t-2 border-t-navy">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-navy/60">
                  {t.impact.studentsSupported}
                </span>
                <Users className="w-4 h-4 text-navy" />
              </div>
              <p className="font-editorial text-3xl font-bold text-navy mt-1.5">{approvedMembers}+</p>
              <p className="text-[11px] text-laurel font-semibold mt-0.5">Verified Members</p>
            </Tilt3DCard>

            <Tilt3DCard maxTilt={6} className="card-ivory card-3d rounded-xl p-4 sm:p-5 border-t-2 border-t-saffron">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-navy/60">
                  {t.impact.scholarshipsAwarded}
                </span>
                <Landmark className="w-4 h-4 text-saffron" />
              </div>
              <p className="font-editorial text-3xl font-bold text-navy mt-1.5">
                ₹{(totalCollected / 100000).toFixed(1)}L+
              </p>
              <p className="text-[11px] text-gold-deep font-semibold mt-0.5">
                {db.fundSummaries.length} Audited Funds
              </p>
            </Tilt3DCard>

            <Tilt3DCard maxTilt={6} className="card-ivory card-3d rounded-xl p-4 sm:p-5 border-t-2 border-t-sky">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-navy/60">
                  {t.impact.mentorshipSessions}
                </span>
                <Compass className="w-4 h-4 text-sky" />
              </div>
              <p className="font-editorial text-3xl font-bold text-navy mt-1.5">{totalSessions}+</p>
              <p className="text-[11px] text-sky font-semibold mt-0.5">1-on-1 Sessions</p>
            </Tilt3DCard>

            <Tilt3DCard maxTilt={6} className="card-ivory card-3d rounded-xl p-4 sm:p-5 border-t-2 border-t-laurel">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-navy/60">
                  {t.impact.communityEvents}
                </span>
                <Calendar className="w-4 h-4 text-laurel" />
              </div>
              <p className="font-editorial text-3xl font-bold text-navy mt-1.5">{db.events.length}+</p>
              <p className="text-[11px] text-laurel font-semibold mt-0.5">Active Programs</p>
            </Tilt3DCard>
          </div>
        </div>
      </section>

      {/* 3. Interactive 3-Pillar Explorer */}
      <section className="py-12 bg-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                Core Mission
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
                GT ECA Meena Educational &amp; Welfare Association
              </h2>
            </div>

            <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-ivory-soft border border-navy/12">
              {[
                { key: "education" as const, label: "Education", icon: Award },
                { key: "welfare" as const, label: "Welfare Aid", icon: HeartHandshake },
                { key: "careers" as const, label: "SANGAM Network", icon: Briefcase },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activePillar === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActivePillar(tab.key)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                      active
                        ? "bg-navy text-gold shadow-sm"
                        : "text-navy/75 hover:text-navy hover:bg-ivory"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Tilt3DCard maxTilt={3} className="card-ivory-elevated rounded-2xl p-6 sm:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 space-y-4">
                <h3 className="font-editorial text-2xl font-bold text-navy">{activePillarData.title}</h3>
                <p className="text-sm text-navy/80 max-w-2xl">{activePillarData.tagline}</p>
                <div className="flex flex-wrap gap-2.5">
                  {activePillarData.points.map((pt) => (
                    <span
                      key={pt}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ivory border border-navy/12 text-xs font-medium text-navy"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-laurel" />
                      {pt}
                    </span>
                  ))}
                </div>
              </div>
              <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4 border-t lg:border-t-0 lg:border-l border-navy/12 pt-4 lg:pt-0 lg:pl-6">
                <div className="lg:text-right">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gold-deep">
                    {activePillarData.metricLabel}
                  </p>
                  <p className="font-editorial text-3xl font-bold text-navy mt-0.5">
                    {activePillarData.metricValue}
                  </p>
                </div>
                <Link
                  href={activePillarData.href}
                  className="btn-navy px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-2"
                >
                  {activePillarData.cta}
                  <ArrowRight className="w-3.5 h-3.5 text-gold" />
                </Link>
              </div>
            </div>
          </Tilt3DCard>
        </div>
      </section>

      {/* 4. Recognition, Achievers & Honors Showcase */}
      <section className="py-12 bg-ivory-soft border-t border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                <Trophy className="w-3.5 h-3.5 text-saffron" />
                Recognition &amp; Community Pride
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
                Recognised Achievers, Mentors &amp; Ventures
              </h2>
            </div>

            <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-ivory border border-navy/12">
              {[
                { key: "pitches" as const, label: `Pitches & Startups (${(db.pitches ?? []).length})` },
                { key: "mentors" as const, label: `SANGAM Mentors (${db.mentors.length})` },
                { key: "achievements" as const, label: "Honors & Milestones" },
                { key: "ventures" as const, label: "Alumni Ventures" },
              ].map((tItem) => (
                <button
                  key={tItem.key}
                  type="button"
                  onClick={() => setRecognitionTab(tItem.key)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                    recognitionTab === tItem.key
                      ? "bg-navy text-gold shadow-sm"
                      : "text-navy/75 hover:text-navy"
                  }`}
                >
                  {tItem.label}
                </button>
              ))}
            </div>
          </div>

          {recognitionTab === "pitches" && (
            (db.pitches ?? []).length === 0 ? (
              <div className="card-ivory rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-l-4 border-l-saffron">
                <div>
                  <h3 className="font-editorial text-xl font-bold text-navy">
                    Pitch Your Product, Freelance Service, or Final-Year Startup
                  </h3>
                  <p className="text-xs sm:text-sm text-navy/75 mt-1 max-w-2xl">
                    Score your project against the 100-point Association Startup Criteria and connect directly with
                    SANGAM—2026 alumni for mentorship, funding, or hiring.
                  </p>
                </div>
                <Link href="/community#pitches" className="btn-gold px-5 py-2.5 rounded-lg text-xs shrink-0">
                  Open Pitch Feed →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {(db.pitches ?? []).slice(0, 3).map((pitch) => (
                  <Tilt3DCard key={pitch.id} maxTilt={5} className="card-ivory card-3d rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="px-2.5 py-0.5 rounded-full badge-gold text-[10px] font-bold">
                          {pitch.category}
                        </span>
                        <span className="text-[11px] font-bold text-laurel">{pitch.selectionStatus}</span>
                      </div>
                      <h3 className="font-editorial text-lg font-bold text-navy leading-snug">{pitch.title}</h3>
                      <p className="text-xs text-navy/75 mt-2 line-clamp-2">{pitch.summary}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-navy/10 flex items-center justify-between text-xs">
                      <span className="font-semibold text-gold-deep truncate">{pitch.authorName}</span>
                      <Link href="/community#pitches" className="font-semibold text-navy hover:text-gold-deep shrink-0">
                        Support / View →
                      </Link>
                    </div>
                  </Tilt3DCard>
                ))}
              </div>
            )
          )}

          {recognitionTab === "achievements" && (
            db.news.length === 0 ? (
              <div className="card-ivory rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-editorial text-lg font-bold text-navy">
                    Share Real Student &amp; Alumni Achievements
                  </h3>
                  <p className="text-xs text-navy/70 mt-1">
                    Nominate GATE, UPSC, RAS, PSU selections, or academic milestones for community recognition.
                  </p>
                </div>
                <Link href="/opportunities#news" className="btn-navy px-4 py-2 rounded-lg text-xs shrink-0">
                  Submit Achievement →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {db.news.slice(0, 3).map((item) => (
                  <Tilt3DCard key={item.id} maxTilt={5} className="card-ivory card-3d rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2.5 py-0.5 rounded-full badge-gold text-[10px] font-bold">
                          {item.category}
                        </span>
                        <span className="text-[11px] text-navy/55">{item.date}</span>
                      </div>
                      <h3 className="font-editorial text-lg font-bold text-navy leading-snug">{item.title}</h3>
                      <p className="text-xs text-navy/75 mt-2 line-clamp-2">{item.summary}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-navy/10 flex items-center justify-between text-xs">
                      <span className="font-semibold text-gold-deep truncate">{item.author}</span>
                      <Link href="/opportunities#news" className="font-semibold text-navy hover:text-gold-deep shrink-0">
                        Nominate / View →
                      </Link>
                    </div>
                  </Tilt3DCard>
                ))}
              </div>
            )
          )}

          {recognitionTab === "mentors" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {db.mentors.slice(0, 4).map((m) => (
                <Tilt3DCard key={m.id} maxTilt={6} className="card-ivory card-3d rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="px-2.5 py-0.5 rounded-full badge-gold text-[10px] font-bold">
                        {m.specialization}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-saffron">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {m.rating.toFixed(1)}
                      </span>
                    </div>
                    <h3 className="font-editorial text-base font-bold text-navy">{m.name}</h3>
                    <p className="text-xs text-navy/70 mt-0.5 truncate">{m.designation}</p>
                    <p className="text-[11px] text-gold-deep font-semibold truncate">{m.organization}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-navy/10 flex items-center justify-between text-xs">
                    <span className="text-navy/60">{m.experienceYears}+ yrs exp</span>
                    <Link href="/community#mentorship" className="font-semibold text-navy hover:text-gold-deep">
                      Book 1-on-1 →
                    </Link>
                  </div>
                </Tilt3DCard>
              ))}
            </div>
          )}

          {recognitionTab === "ventures" && (
            db.startups.length === 0 ? (
              <div className="card-ivory rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-editorial text-lg font-bold text-navy">
                    Showcase Alumni Ventures &amp; Final-Year Startups
                  </h3>
                  <p className="text-xs text-navy/70 mt-1">
                    Publish your startup pitch in the Community Feed to connect with alumni founders and mentors.
                  </p>
                </div>
                <Link href="/community#pitches" className="btn-gold px-4 py-2 rounded-lg text-xs shrink-0">
                  Pitch Startup →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {db.startups.slice(0, 2).map((stp) => (
                  <Tilt3DCard key={stp.id} maxTilt={5} className="card-ivory card-3d rounded-2xl p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="px-2.5 py-0.5 rounded-full badge-gold text-[10px] font-bold">
                          {stp.sector}
                        </span>
                        <span className="text-[11px] font-semibold text-laurel">{stp.stage}</span>
                      </div>
                      <h3 className="font-editorial text-xl font-bold text-navy">{stp.companyName}</h3>
                      <p className="text-xs font-semibold text-gold-deep mt-0.5">
                        {stp.founderName} · {stp.batch} · {stp.city}
                      </p>
                      <p className="text-xs text-navy/75 mt-2 line-clamp-2">{stp.summary}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-navy/10 flex items-center justify-between text-xs">
                      <span className="text-navy/65 truncate">{stp.lookingFor}</span>
                      <Link href="/community#startups" className="font-semibold text-navy hover:text-gold-deep shrink-0">
                        Collaborate →
                      </Link>
                    </div>
                  </Tilt3DCard>
                ))}
              </div>
            )
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-navy/70">
              Know a student or alumni milestone in UPSC, RAS, GATE, PSUs, or MSMEs?
            </p>
            <Link href="/opportunities#news" className="btn-gold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" />
              Submit for Recognition
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Compact Interactive Grants / Events + Executive Spotlight */}
      <section className="py-12 bg-ivory border-y border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex gap-1.5 p-1 rounded-xl bg-ivory-soft border border-navy/12">
                <button
                  type="button"
                  onClick={() => setProgramTab("scholarships")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    programTab === "scholarships" ? "bg-navy text-ivory" : "text-navy/75 hover:text-navy"
                  }`}
                >
                  Scholarships ({db.scholarships.length})
                </button>
                <button
                  type="button"
                  onClick={() => setProgramTab("events")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    programTab === "events" ? "bg-navy text-ivory" : "text-navy/75 hover:text-navy"
                  }`}
                >
                  Events ({db.events.length})
                </button>
              </div>
              <Link
                href={programTab === "scholarships" ? "/education" : "/opportunities"}
                className="text-xs font-semibold text-navy hover:text-gold-deep"
              >
                View All →
              </Link>
            </div>

            {programTab === "scholarships" ? (
              <div className="space-y-3">
                {db.scholarships.slice(0, 3).map((sch) => (
                  <div key={sch.id} className="card-ivory card-3d rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded-full badge-gold text-[10px] font-bold">
                          {sch.category}
                        </span>
                        <span className="text-[11px] text-navy/60">Deadline: {sch.deadline}</span>
                      </div>
                      <h3 className="font-editorial text-base sm:text-lg font-bold text-navy truncate">{sch.title}</h3>
                      <p className="text-xs text-navy/70 mt-0.5 line-clamp-1">{sch.description}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-lg font-bold text-navy">₹{sch.amountInr.toLocaleString("en-IN")}</p>
                        <p className="text-[10px] text-navy/60">{sch.seatsAvailable} Seats</p>
                      </div>
                      <Link href="/education" className="btn-gold px-3 py-2 rounded-lg text-xs">
                        Apply
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : db.events.length === 0 ? (
              <div className="card-ivory rounded-xl p-6 text-center space-y-2.5">
                <p className="font-editorial text-lg font-bold text-navy">No Upcoming Events Scheduled Yet</p>
                <p className="text-xs text-navy/70">
                  Committee coordinators can publish annual conclaves and workshops in the Opportunities &amp; Admin
                  console.
                </p>
                <Link href="/opportunities#events" className="btn-navy px-4 py-2 rounded-lg text-xs inline-block">
                  Open Events Hub →
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {db.events.slice(0, 3).map((ev) => (
                  <div key={ev.id} className="card-ivory card-3d rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-gold-deep flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" /> {ev.date} · {ev.mode}
                      </p>
                      <h3 className="font-editorial text-base sm:text-lg font-bold text-navy truncate mt-0.5">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-navy/70 mt-0.5 truncate">{ev.venue}</p>
                    </div>
                    <Link href="/opportunities" className="btn-navy px-3.5 py-2 rounded-lg text-xs shrink-0">
                      Get Pass →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                Executive Desk
              </span>
              <div className="inline-flex gap-1 p-0.5 rounded-lg bg-ivory-soft border border-navy/12 text-[11px]">
                <button
                  type="button"
                  onClick={() => setActiveLeader("president")}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    activeLeader === "president" ? "bg-navy text-gold" : "text-navy/70"
                  }`}
                >
                  President
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLeader("secretary")}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    activeLeader === "secretary" ? "bg-navy text-gold" : "text-navy/70"
                  }`}
                >
                  Secretary
                </button>
              </div>
            </div>

            <Tilt3DCard maxTilt={5} className="card-navy rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-gold text-navy font-editorial font-bold flex items-center justify-center text-base shrink-0">
                  {activeLeaderData.initials}
                </div>
                <div>
                  <h3 className="font-editorial text-lg font-bold text-ivory">{activeLeaderData.name}</h3>
                  <p className="text-[11px] text-gold uppercase tracking-wider">{activeLeaderData.role}</p>
                </div>
              </div>
              <p className="text-sm text-ivory/85 leading-relaxed">&ldquo;{activeLeaderData.quote}&rdquo;</p>
              <div className="pt-2 border-t border-ivory/15 flex items-center justify-between text-xs">
                <Link href="/about" className="text-gold hover:underline font-semibold">
                  Committee &amp; Governance →
                </Link>
                <Link href="/portal/member?tab=register" className="text-ivory/80 hover:text-gold">
                  + Join SANGAM
                </Link>
              </div>
            </Tilt3DCard>
          </div>
        </div>
      </section>

      {/* 6. Compact 3D Quick-Module Grid */}
      <section className="py-12 bg-ivory-soft">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">Quick Access</span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
                Explore Platform Services
              </h2>
            </div>
            <p className="text-xs text-navy/65">Click any card to open the tool directly</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            {[
              { icon: Users, title: "Member & QR Portal", href: "/portal/member", desc: "Add or update details & ID card" },
              { icon: Award, title: "Scholarship Finder", href: "/education", desc: "Check eligibility & apply online" },
              { icon: HeartHandshake, title: "Student Welfare", href: "/welfare", desc: "Fee aid, laptops & blood donors" },
              { icon: Compass, title: "1-on-1 Mentorship", href: "/community#mentorship", desc: "RAS officers, PSUs & tech mentors" },
              { icon: Briefcase, title: "Jobs & Referrals", href: "/opportunities", desc: "Careers, internships & events" },
              { icon: BookOpen, title: "GATE / RAS Prep", href: "/education#learning-centre", desc: "Notes, papers & practice tests" },
              { icon: Landmark, title: "Fund Transparency", href: "/donate", desc: "Live corpus & instant receipts" },
              { icon: Building2, title: "Startup & MSME", href: "/community#startups", desc: "Alumni-founded ventures" },
              { icon: ShieldCheck, title: "Admin ERP", href: "/portal/admin", desc: "11-role governance & audits" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Tilt3DCard key={item.title} maxTilt={6} className="card-ivory card-3d rounded-xl">
                  <Link href={item.href} className="p-4 flex items-center gap-3.5 group">
                    <div className="w-10 h-10 rounded-lg bg-navy text-gold flex items-center justify-center shrink-0 group-hover:bg-gold group-hover:text-navy transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-navy group-hover:text-gold-deep transition-colors truncate">
                        {item.title}
                      </h3>
                      <p className="text-xs text-navy/65 truncate">{item.desc}</p>
                    </div>
                  </Link>
                </Tilt3DCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Interactive FAQ Section & Bottom CTA */}
      <section id="faq" className="py-14 bg-ivory border-t border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Support & Quick Navigation Card */}
            <div className="lg:col-span-5">
              <div className="card-ivory-elevated rounded-2xl p-6 sm:p-7 border-t-4 border-t-navy space-y-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full badge-gold text-[11px] font-bold uppercase tracking-[0.14em]">
                    <HelpCircle className="w-3.5 h-3.5 text-saffron" />
                    Frequently Asked Questions
                  </span>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-3">
                    Quick Answers &amp; Direct Help
                  </h2>
                  <p className="text-xs sm:text-sm text-navy/75 mt-2 leading-relaxed">
                    Everything students, alumni, and donors need to navigate SANGAM—2026 smoothly.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      icon: UserPlus,
                      title: "Add or Update SANGAM Profile",
                      sub: "Register or edit Batches 1998–2025 details",
                      href: "/portal/member?tab=register",
                    },
                    {
                      icon: Award,
                      title: "Check Scholarship Eligibility",
                      sub: "Match grants & apply online",
                      href: "/education#eligibility-finder",
                    },
                    {
                      icon: ShieldCheck,
                      title: "Verify Member ID or Receipt",
                      sub: "Instant QR lookup for records",
                      href: "/verify",
                    },
                  ].map((shortcut) => {
                    const SIcon = shortcut.icon;
                    return (
                      <Link
                        key={shortcut.href}
                        href={shortcut.href}
                        className="group flex items-center justify-between gap-3 p-3.5 rounded-xl bg-ivory border border-navy/12 hover:border-gold hover:-translate-y-0.5 transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-navy text-gold flex items-center justify-center shrink-0 group-hover:bg-gold group-hover:text-navy transition-colors">
                            <SIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-navy truncate">{shortcut.title}</p>
                            <p className="text-[11px] text-navy/60 truncate">{shortcut.sub}</p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-navy/40 group-hover:text-gold-deep group-hover:translate-x-0.5 transition-all shrink-0" />
                      </Link>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-navy/10 flex items-center justify-between text-xs text-navy/70">
                  <span>Need tailored help?</span>
                  <span className="font-semibold text-navy">Ask AI Sahayak ↘</span>
                </div>
              </div>
            </div>

            {/* Right Interactive Category Filter + Numbered Accordion */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-ivory-soft border border-navy/12">
                  {(["All", "Directory", "Grants & Aid", "Trust & Audit"] as const).map((cat) => {
                    const active = faqCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setFaqCategory(cat);
                          const nextList = cat === "All" ? HOME_FAQS : HOME_FAQS.filter((f) => f.category === cat);
                          setOpenFaqQuestion(nextList[0]?.question ?? null);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                          active ? "bg-navy text-gold shadow-sm" : "text-navy/75 hover:text-navy"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-semibold text-navy/60">
                  {visibleFaqs.length} {visibleFaqs.length === 1 ? "Topic" : "Topics"}
                </span>
              </div>

              <div className="space-y-3">
                {visibleFaqs.map((faq, idx) => {
                  const isOpen = openFaqQuestion === faq.question;
                  const numLabel = String(idx + 1).padStart(2, "0");
                  return (
                    <div
                      key={faq.question}
                      className={`rounded-2xl border transition-all overflow-hidden ${
                        isOpen
                          ? "bg-ivory border-gold border-l-4 border-l-gold shadow-md"
                          : "bg-ivory border-navy/14 hover:border-gold/60 shadow-xs"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqQuestion(isOpen ? null : faq.question)}
                        aria-expanded={isOpen}
                        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                      >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                              isOpen ? "bg-navy text-gold" : "bg-ivory-soft text-navy/75 border border-navy/12"
                            }`}
                          >
                            {numLabel}
                          </span>
                          <div className="min-w-0">
                            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-gold-deep mb-0.5">
                              {faq.category}
                            </span>
                            <h3 className="font-editorial text-sm sm:text-base font-bold text-navy leading-snug">
                              {faq.question}
                            </h3>
                          </div>
                        </div>

                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            isOpen
                              ? "bg-gold text-navy"
                              : "bg-ivory-soft text-navy/70 border border-navy/15"
                          }`}
                        >
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ${
                              isOpen ? "rotate-180" : ""
                            }`}
                          />
                        </span>
                      </button>

                      {isOpen && (
                        <div className="px-5 pb-5 pt-3 border-t border-navy/10 bg-ivory-soft/50 sm:pl-[4.1rem] space-y-3">
                          <p className="text-xs sm:text-sm text-navy/80 leading-relaxed max-w-2xl">
                            {faq.answer}
                          </p>
                          <Link
                            href={faq.actionHref}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-navy hover:text-gold-deep underline underline-offset-4"
                          >
                            {faq.actionLabel} <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Compact CTA Banner */}
          <div className="card-navy rounded-2xl p-6 sm:p-8 border-2 border-gold flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold">
                <CheckCircle2 className="w-4 h-4" />
                <span>SANGAM—2026 Digital Network</span>
              </div>
              <h2 className="font-editorial text-xl sm:text-2xl font-bold text-ivory">
                Join the Directory, Mentor Juniors, or Support a Scholar
              </h2>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link href="/portal/member?tab=register" className="btn-gold px-5 py-2.5 rounded-lg text-xs">
                Add / Update Profile
              </Link>
              <Link href="/donate" className="btn-outline-ivory px-5 py-2.5 rounded-lg text-xs">
                Donate &amp; Audit
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
