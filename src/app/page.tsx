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
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { UI_COPY } from "@/lib/i18n";
import { QrCodeMatrix } from "@/components/QrCodeMatrix";
import { EcaLogo } from "@/components/EcaLogo";
import { Tilt3DCard } from "@/components/Tilt3DCard";

type PillarKey = "education" | "welfare" | "careers";
type ProgramTab = "scholarships" | "events";
type LeaderKey = "president" | "secretary";

export default function HomePage() {
  const router = useRouter();
  const { db, language } = usePlatform();
  const t = UI_COPY[language];

  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [quickVerifyId, setQuickVerifyId] = useState("");
  const [activePillar, setActivePillar] = useState<PillarKey>("education");
  const [programTab, setProgramTab] = useState<ProgramTab>("scholarships");
  const [activeLeader, setActiveLeader] = useState<LeaderKey>("president");

  const totalCollected = db.fundSummaries.reduce((acc, f) => acc + f.collectedInr, 0);
  const approvedMembers = db.members.filter((m) => m.status === "Approved").length;
  const totalSessions = db.mentors.reduce((s, m) => s + m.sessionsCompleted, 0);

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
      initials: "RP",
      name: "Dr. Rajendra Prasad Meena",
      role: "President · GT ECA Meena Association",
      quote:
        "No deserving scholar within our community should pause their education for lack of exam fees, mentorship, or timely guidance.",
    },
    secretary: {
      initials: "MK",
      name: "Er. Mahesh Kumar Meena",
      role: "General Secretary · Batch 2008 (EE)",
      quote:
        "Uniting alumni across PSUs, civil services, technology, and entrepreneurship with QR-verified IDs and open fund accountability.",
    },
  };

  const handleQuickVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickVerifyId.trim() || "ECAM-2026-0108";
    router.push(`/verify/${encodeURIComponent(cleaned)}`);
  };

  const activePillarData = pillars[activePillar];
  const activeLeaderData = leaders[activeLeader];

  return (
    <div>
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
                <span>{t.hero.eyebrow}</span>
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
                          <p className="font-editorial text-lg font-bold truncate">Rohitash Meena</p>
                          <p className="text-xs text-ivory/80">B.Tech CSE · Batch 2027</p>
                          <p className="text-xs font-mono text-gold pt-0.5">ID: ECAM-2026-0108</p>
                        </div>
                        <QrCodeMatrix value="ECAM-2026-0108" size={78} inverted />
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
                        <Link href="/portal/member" className="font-semibold text-navy hover:text-gold-deep underline underline-offset-4">
                          Member Portal →
                        </Link>
                        <Link href="/verify/ECAM-2026-0108" className="font-semibold text-navy/75 hover:text-navy">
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

      {/* 3. Interactive 3-Pillar Explorer (Decluttered Tabs + 3D Spotlight) */}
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

      {/* 4. Compact Interactive Grants / Events + Executive Spotlight */}
      <section className="py-12 bg-ivory-soft border-y border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Tabbed Scholarships & Events */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex gap-1.5 p-1 rounded-xl bg-ivory border border-navy/12">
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

          {/* Interactive Leadership Spotlight */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                Executive Desk
              </span>
              <div className="inline-flex gap-1 p-0.5 rounded-lg bg-ivory border border-navy/12 text-[11px]">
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

      {/* 5. Compact 3D Quick-Module Grid */}
      <section className="py-12 bg-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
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
