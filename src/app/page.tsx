"use client";

import React from "react";
import Link from "next/link";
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
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { UI_COPY } from "@/lib/i18n";
import { QrCodeMatrix } from "@/components/QrCodeMatrix";
import { EcaLogo } from "@/components/EcaLogo";

export default function HomePage() {
  const { db, language } = usePlatform();
  const t = UI_COPY[language];

  const totalCollected = db.fundSummaries.reduce((acc, f) => acc + f.collectedInr, 0);
  const approvedMembers = db.members.filter((m) => m.status === "Approved").length;

  return (
    <div>
      {/* 1. Premium Institutional Hero Section */}
      <section className="relative bg-navy text-ivory overflow-hidden border-b-4 border-gold">
        <div className="pointer-events-none absolute -right-16 top-1/2 -translate-y-1/2 opacity-[0.07] hidden lg:block">
          <EcaLogo size={420} alt="" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full badge-gold-on-navy text-xs font-semibold tracking-[0.18em] uppercase">
                <Sparkles className="w-3.5 h-3.5 text-gold" />
                <span>{t.hero.eyebrow}</span>
              </div>

              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.4rem] font-bold leading-[1.12] tracking-tight text-ivory">
                {t.hero.headline}
              </h1>

              <p className="text-base sm:text-lg text-ivory/80 leading-relaxed max-w-2xl">
                {t.hero.subtext}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/education"
                  className="btn-gold px-6 py-3.5 rounded-md text-sm inline-flex items-center gap-2 shadow-lg"
                >
                  {t.hero.ctaPrimary}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/portal/member"
                  className="btn-outline-ivory px-6 py-3.5 rounded-md text-sm inline-flex items-center gap-2"
                >
                  {t.hero.ctaSecondary}
                </Link>
                <Link
                  href="/donate"
                  className="px-4 py-3 text-sm font-semibold text-gold hover:underline underline-offset-4 inline-flex items-center gap-1.5"
                >
                  {t.hero.ctaDonate} →
                </Link>
              </div>

              {/* Three Connected Experiences Strip */}
              <div className="pt-6 border-t border-ivory/15 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Link
                  href="/education"
                  className="p-3.5 rounded-lg bg-ivory/5 border border-ivory/15 hover:border-gold/60 transition-colors"
                >
                  <p className="text-xs font-semibold text-gold uppercase tracking-wider">Student Portal</p>
                  <p className="text-xs text-ivory/75 mt-1">Scholarships, Welfare Aid & Mentors</p>
                </Link>
                <Link
                  href="/portal/member"
                  className="p-3.5 rounded-lg bg-ivory/5 border border-ivory/15 hover:border-gold/60 transition-colors"
                >
                  <p className="text-xs font-semibold text-gold uppercase tracking-wider">Member Portal</p>
                  <p className="text-xs text-ivory/75 mt-1">Digital QR ID, Referrals & Directory</p>
                </Link>
                <Link
                  href="/portal/admin"
                  className="p-3.5 rounded-lg bg-ivory/5 border border-ivory/15 hover:border-gold/60 transition-colors"
                >
                  <p className="text-xs font-semibold text-gold uppercase tracking-wider">Admin ERP</p>
                  <p className="text-xs text-ivory/75 mt-1">11-Role RBAC, Approvals & Audit Logs</p>
                </Link>
              </div>
            </div>

            {/* Right Column: Live Digital Identity & Impact Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-ivory text-navy p-6 sm:p-7 border-2 border-gold shadow-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-navy/12 pb-4">
                  <div className="flex items-center gap-3">
                    <EcaLogo size={42} />
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-deep">
                        Smart QR Identity Preview
                      </span>
                      <h2 className="font-editorial text-xl font-bold text-navy mt-0.5">
                        Verified Digital Member Card
                      </h2>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full badge-gold text-[11px] font-semibold">
                    Live System
                  </span>
                </div>

                <div className="rounded-xl bg-navy text-ivory p-5 border border-gold/60 flex items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-gold font-semibold">
                      ECA Meena Association
                    </p>
                    <p className="font-editorial text-lg font-bold truncate">Rohitash Meena</p>
                    <p className="text-xs text-ivory/80">B.Tech CSE · Batch 2027 · Ajmer</p>
                    <p className="text-xs font-mono text-gold pt-1">ID: ECAM-2026-0108</p>
                  </div>
                  <QrCodeMatrix value="ECAM-2026-0108" size={82} inverted />
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-ivory-soft border border-navy/10">
                    <p className="text-navy/65">Active Scholarships</p>
                    <p className="text-lg font-bold text-navy mt-0.5">{db.scholarships.length} Programs</p>
                  </div>
                  <div className="p-3 rounded-lg bg-ivory-soft border border-navy/10">
                    <p className="text-navy/65">Verified Corpus</p>
                    <p className="text-lg font-bold text-navy mt-0.5">
                      ₹{(totalCollected / 100000).toFixed(1)} Lakh+
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <Link href="/portal/member" className="font-semibold text-navy hover:text-gold-deep underline underline-offset-4">
                    Open Your Member Portal →
                  </Link>
                  <Link href="/verify/ECAM-2026-0108" className="font-semibold text-navy/75 hover:text-navy">
                    Test QR Verification
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Verified Impact Bar (with explicit Illustrative vs Live clarification) */}
      <section className="bg-ivory-soft border-b border-navy/12 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                Measurable Accountability
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
                {t.impact.title}
              </h2>
            </div>
            <p className="text-xs text-navy/70 max-w-md border-l-2 border-gold pl-3">
              {t.impact.disclaimer}
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card-ivory rounded-xl p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-navy/65">
                {t.impact.studentsSupported}
              </p>
              <p className="font-editorial text-3xl sm:text-4xl font-bold text-navy mt-2">250+</p>
              <p className="text-xs text-gold-deep font-medium mt-1">Illustrative Target · {approvedMembers} Live Profiles</p>
            </div>
            <div className="card-ivory rounded-xl p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-navy/65">
                {t.impact.scholarshipsAwarded}
              </p>
              <p className="font-editorial text-3xl sm:text-4xl font-bold text-navy mt-2">
                ₹{(totalCollected / 100000).toFixed(1)}L+
              </p>
              <p className="text-xs text-gold-deep font-medium mt-1">Tracked across {db.fundSummaries.length} Audited Funds</p>
            </div>
            <div className="card-ivory rounded-xl p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-navy/65">
                {t.impact.mentorshipSessions}
              </p>
              <p className="font-editorial text-3xl sm:text-4xl font-bold text-navy mt-2">
                {db.mentors.reduce((s, m) => s + m.sessionsCompleted, 0)}+
              </p>
              <p className="text-xs text-gold-deep font-medium mt-1">Live Logged Alumni Sessions</p>
            </div>
            <div className="card-ivory rounded-xl p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-navy/65">
                {t.impact.communityEvents}
              </p>
              <p className="font-editorial text-3xl sm:text-4xl font-bold text-navy mt-2">25+</p>
              <p className="text-xs text-gold-deep font-medium mt-1">Seminars, Camps & Conclaves</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Complementary Purpose & Three Core Pillars */}
      <section className="py-16 bg-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl mb-12">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              Purpose & Identity
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-navy mt-2">
              GT ECA Meena Educational &amp; Welfare Association — SANGAM 2026
            </h2>
            <p className="text-navy/75 mt-3 leading-relaxed">
              &ldquo;Jai Meenesh&rdquo; — Uniting every batch from 1998 to 2025, GT ECA Meena Educational &amp; Welfare
              Association connects pass-out seniors, current seniors, and incoming engineering students for scholarships,
              emergency assistance, career referrals, 1-on-1 mentorship, and transparent community upliftment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card-ivory-elevated rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-xl bg-navy text-gold flex items-center justify-center mb-5">
                  <Award className="w-6 h-6" />
                </div>
                <h3 className="font-editorial text-xl font-bold text-navy">
                  1. Education & Scholarships
                </h3>
                <p className="text-sm text-navy/75 mt-2.5 leading-relaxed">
                  Merit and need-based fellowships, smart eligibility matching, document verification, GATE/UPSC/RAS
                  study hubs, and transparent disbursement tracking.
                </p>
              </div>
              <Link
                href="/education"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-gold-deep"
              >
                Explore Scholarships & Finder <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="card-ivory-elevated rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-xl bg-navy text-gold flex items-center justify-center mb-5">
                  <HeartHandshake className="w-6 h-6" />
                </div>
                <h3 className="font-editorial text-xl font-bold text-navy">
                  2. Student & Social Welfare
                </h3>
                <p className="text-sm text-navy/75 mt-2.5 leading-relaxed">
                  Private assistance requests for exam fees, hostel relief, laptops, and books — alongside a dedicated
                  Women & Girls Empowerment wing and Blood Donor network.
                </p>
              </div>
              <Link
                href="/welfare"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-gold-deep"
              >
                Open Welfare Portal <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="card-ivory-elevated rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-xl bg-navy text-gold flex items-center justify-center mb-5">
                  <Briefcase className="w-6 h-6" />
                </div>
                <h3 className="font-editorial text-xl font-bold text-navy">
                  3. Careers, Mentorship & MSME
                </h3>
                <p className="text-sm text-navy/75 mt-2.5 leading-relaxed">
                  Verified alumni referral network, PSU & private job alerts, 1-on-1 mentorship with RAS officers and
                  senior engineers, and an entrepreneur showcase.
                </p>
              </div>
              <Link
                href="/community"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-gold-deep"
              >
                Connect with Mentors <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Leadership Messages (President & Secretary) */}
      <section className="py-16 bg-navy text-ivory border-y border-gold/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold">
                Institutional Leadership
              </span>
              <h2 className="font-editorial text-3xl font-bold text-ivory mt-1">
                Messages from the Executive Desk
              </h2>
            </div>
            <Link href="/about" className="text-sm font-semibold text-gold hover:underline underline-offset-4">
              Read Constitution & Committee Roster →
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-ivory/5 border border-gold/35 p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-gold text-navy font-editorial font-bold flex items-center justify-center text-lg">
                  RP
                </div>
                <div>
                  <h3 className="font-editorial text-lg font-bold text-ivory">Dr. Rajendra Prasad Meena</h3>
                  <p className="text-xs text-gold uppercase tracking-wider">President · ECA Meena Association</p>
                </div>
              </div>
              <p className="text-sm text-ivory/80 leading-relaxed">
                &ldquo;No deserving student at GT ECA Meena or within our wider community should pause their
                education for lack of exam fees, mentorship, or timely guidance. This digital platform ensures every
                rupee donated and every application submitted is transparent, dignified, and accountable.&rdquo;
              </p>
            </div>

            <div className="rounded-2xl bg-ivory/5 border border-gold/35 p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-gold text-navy font-editorial font-bold flex items-center justify-center text-lg">
                  MK
                </div>
                <div>
                  <h3 className="font-editorial text-lg font-bold text-ivory">Er. Mahesh Kumar Meena</h3>
                  <p className="text-xs text-gold uppercase tracking-wider">General Secretary · Batch 2008 (EE)</p>
                </div>
              </div>
              <p className="text-sm text-ivory/80 leading-relaxed">
                &ldquo;Our alumni across PSUs, state administration, software engineering, and entrepreneurship are
                committed to paying it forward. Through verified referrals, QR-authenticated member IDs, and committee
                accountability, we are building a lasting support ecosystem.&rdquo;
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Featured Scholarships & Upcoming Events */}
      <section className="py-16 bg-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Scholarships Preview */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                  2026–27 Grants
                </span>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
                  Active Scholarship Programs
                </h2>
              </div>
              <Link href="/education" className="text-sm font-semibold text-navy hover:text-gold-deep">
                View All →
              </Link>
            </div>

            <div className="space-y-4">
              {db.scholarships.slice(0, 3).map((sch) => (
                <div key={sch.id} className="card-ivory rounded-xl p-5 hover:border-gold transition-colors">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full badge-gold text-[11px] font-semibold mb-2">
                        {sch.category}
                      </span>
                      <h3 className="font-editorial text-lg font-bold text-navy">{sch.title}</h3>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-navy">₹{sch.amountInr.toLocaleString("en-IN")}</p>
                      <p className="text-[11px] text-navy/65">Deadline: {sch.deadline}</p>
                    </div>
                  </div>
                  <p className="text-sm text-navy/75 mt-2">{sch.description}</p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-navy/70">
                    <span>Min Aggregate: {sch.minPercentage}% · Seats: {sch.seatsAvailable}</span>
                    <Link href="/education" className="font-semibold text-navy underline decoration-gold underline-offset-4">
                      Check Eligibility & Apply
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Events & News */}
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                  Calendar & Updates
                </span>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
                  Upcoming Programs
                </h2>
              </div>
              <Link href="/opportunities" className="text-sm font-semibold text-navy hover:text-gold-deep">
                All Events →
              </Link>
            </div>

            <div className="space-y-4">
              {db.events.map((ev) => (
                <div key={ev.id} className="card-ivory-elevated rounded-xl p-5">
                  <div className="flex items-center justify-between text-xs text-gold-deep font-semibold mb-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> {ev.date} · {ev.mode}
                    </span>
                    <span>{ev.registrationsCount}/{ev.capacity} Registered</span>
                  </div>
                  <h3 className="font-editorial text-base font-bold text-navy">{ev.title}</h3>
                  <p className="text-xs text-navy/70 mt-1">{ev.venue}</p>
                  <div className="mt-3">
                    <Link
                      href="/opportunities"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:text-gold-deep"
                    >
                      Get Digital QR Event Pass <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Complete 15-Module Ecosystem Strip */}
      <section className="py-16 bg-ivory-soft border-t border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              Platform Architecture
            </span>
            <h2 className="font-editorial text-3xl font-bold text-navy mt-2">
              All 15 Modules Integrated Into One Cohesive Experience
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            {[
              { icon: Users, title: "Digital Membership & QR ID", href: "/portal/member", desc: "OTP/ID portal, downloadable certificate & QR verification" },
              { icon: Award, title: "Smart Scholarship Finder", href: "/education", desc: "Merit, Need & Girls STEM eligibility engine + receipts" },
              { icon: HeartHandshake, title: "Confidential Student Welfare", href: "/welfare", desc: "Exam fee, hostel, laptop & book assistance tracking" },
              { icon: Compass, title: "1-on-1 Expert Mentorship", href: "/community#mentorship", desc: "Book sessions with RAS officers, engineers & founders" },
              { icon: Briefcase, title: "Careers & Alumni Referrals", href: "/opportunities", desc: "PSU alerts, internships, private jobs & referral board" },
              { icon: BookOpen, title: "GATE / RAS Learning Centre", href: "/education#learning-centre", desc: "Study notes, previous papers & interactive practice quiz" },
              { icon: Landmark, title: "Fund Transparency Dashboard", href: "/donate", desc: "Live fund utilization, UPI donations & instant receipts" },
              { icon: Building2, title: "Startup & MSME Network", href: "/community", desc: "Community business showcase & founder collaboration" },
              { icon: ShieldCheck, title: "11-Role Admin ERP & Audits", href: "/portal/admin", desc: "Granular RBAC permissions and immutable action logs" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className="card-ivory rounded-xl p-5 hover:border-gold transition-colors flex items-start gap-4 group"
                >
                  <div className="w-10 h-10 rounded-lg bg-navy text-gold flex items-center justify-center shrink-0 group-hover:bg-gold group-hover:text-navy transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-navy group-hover:text-gold-deep transition-colors">{item.title}</h3>
                    <p className="text-xs text-navy/70 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Transparency & Join CTA Banner */}
      <section className="py-16 bg-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl bg-navy text-ivory p-8 sm:p-12 border-2 border-gold flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Verified Transparency & Community Governance</span>
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-ivory">
                Ready to Mentor a Student, Apply for Assistance, or Support the Corpus?
              </h2>
              <p className="text-sm text-ivory/80 leading-relaxed">
                Register as a Student, Alumni, Patron, or Life Member in under two minutes — or inspect our live audited
                fund utilization ledger before contributing.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link href="/portal/member" className="btn-gold px-6 py-3.5 rounded-md text-sm">
                Register / Member Portal
              </Link>
              <Link href="/donate" className="btn-outline-ivory px-6 py-3.5 rounded-md text-sm">
                Donate & View Audit
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
