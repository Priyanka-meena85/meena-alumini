"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Droplets,
  HeartHandshake,
  Lock,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
  Briefcase,
  GraduationCap,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import BloodRequestBoard from "@/components/BloodRequestBoard";
import { UI_COPY } from "@/lib/i18n";
import { Member, WelfareRequest } from "@/lib/types";

type WelfareCategory = WelfareRequest["category"];
type WelfareUrgency = WelfareRequest["urgency"];
type WelfareStatus = WelfareRequest["status"];

const WELFARE_CATEGORIES: WelfareCategory[] = [
  "Examination Fee",
  "Hostel & Accommodation",
  "Laptop Assistance",
  "Books & Material",
  "Emergency Educational",
  "Women Empowerment Support",
  "Medical Emergency",
];

const PIPELINE_STAGES: WelfareStatus[] = [
  "Submitted",
  "Assigned",
  "Verification",
  "Approved",
  "Resolved",
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function maskName(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts
    .map((p) => (p.length <= 1 ? p : `${p[0]}${"•".repeat(Math.min(4, p.length - 1))}`))
    .join(" ");
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\s+/g, "");
  if (digits.length <= 4) return "••••";
  return `${digits.slice(0, 3)} ••••• ${digits.slice(-4)}`;
}

export default function WelfarePage() {
  const { db, activeMemberId, language, mutatePlatform, notify } = usePlatform();
  const wt = UI_COPY[language].pages.welfare;

  // Confidential Welfare Request Form State
  const activeMember = useMemo(
    () => db.members.find((m) => m.id === activeMemberId),
    [db.members, activeMemberId]
  );

  const [studentName, setStudentName] = useState<string>(
    activeMember?.fullName ?? "Rohitash Meena"
  );
  const [memberId, setMemberId] = useState<string>(activeMemberId || "SGM-2022-0449");
  const [category, setCategory] = useState<WelfareCategory>("Examination Fee");
  const [amountRequestedInr, setAmountRequestedInr] = useState<string>("6500");
  const [urgency, setUrgency] = useState<WelfareUrgency>("Priority");
  const [summary, setSummary] = useState<string>("");
  const [privateConfidential, setPrivateConfidential] = useState<boolean>(true);
  const [submittingWelfare, setSubmittingWelfare] = useState<boolean>(false);
  const [welfareError, setWelfareError] = useState<string | null>(null);
  const [createdWelfare, setCreatedWelfare] = useState<WelfareRequest | null>(null);

  // Live Request Tracking Lookup State
  const [trackerQuery, setTrackerQuery] = useState<string>("");

  // Blood Donor Filter & Registration State
  const [bloodGroupFilter, setBloodGroupFilter] = useState<string>("All");
  const [cityFilter, setCityFilter] = useState<string>("");
  const [donorFullName, setDonorFullName] = useState<string>("");
  const [donorEmail, setDonorEmail] = useState<string>("");
  const [donorPhone, setDonorPhone] = useState<string>("");
  const [donorCity, setDonorCity] = useState<string>("Ajmer");
  const [donorState, setDonorState] = useState<string>("Rajasthan");
  const [donorBatch, setDonorBatch] = useState<string>("2026");
  const [donorDept, setDonorDept] = useState<string>("Computer Science & Engineering");
  const [donorBloodGroup, setDonorBloodGroup] = useState<string>("O+");
  const [donorConsent, setDonorConsent] = useState<boolean>(true);
  const [registeringDonor, setRegisteringDonor] = useState<boolean>(false);
  const [donorError, setDonorError] = useState<string | null>(null);
  const [registeredDonor, setRegisteredDonor] = useState<Member | null>(null);

  const bloodDonors = useMemo(() => {
    return db.members.filter((m) => {
      if (m.status !== "Approved" || !m.isBloodDonor) return false;
      const matchesGroup =
        bloodGroupFilter === "All" || (m.bloodGroup ?? "").toUpperCase() === bloodGroupFilter;
      const matchesCity =
        !cityFilter.trim() ||
        m.city.toLowerCase().includes(cityFilter.trim().toLowerCase()) ||
        m.state.toLowerCase().includes(cityFilter.trim().toLowerCase());
      return matchesGroup && matchesCity;
    });
  }, [db.members, bloodGroupFilter, cityFilter]);

  const trackedRequests = useMemo(() => {
    const q = trackerQuery.trim().toLowerCase();
    if (!q) return db.welfareRequests;
    return db.welfareRequests.filter(
      (req) =>
        req.id.toLowerCase().includes(q) ||
        req.memberId.toLowerCase().includes(q) ||
        req.category.toLowerCase().includes(q)
    );
  }, [db.welfareRequests, trackerQuery]);

  const womenMentorsCount = useMemo(
    () =>
      db.members.filter(
        (m) =>
          m.isMentor &&
          (m.skills.some((s) => s.toLowerCase().includes("women")) ||
            m.bio.toLowerCase().includes("women") ||
            m.bio.toLowerCase().includes("female"))
      ).length,
    [db.members]
  );

  const handleSelectWomenEmpowermentAssist = () => {
    setCategory("Women Empowerment Support");
    setPrivateConfidential(true);
    const el = document.getElementById("welfare-form");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
    notify("Pre-selected Women Empowerment Support in the confidential request desk.");
  };

  const handleWelfareSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWelfareError(null);

    const amount = Number(amountRequestedInr);
    if (studentName.trim().length < 2) {
      setWelfareError("Please provide student full name (at least 2 characters).");
      return;
    }
    if (memberId.trim().length < 2) {
      setWelfareError("Please provide a valid Member or Student ID.");
      return;
    }
    if (Number.isNaN(amount) || amount < 500) {
      setWelfareError("Minimum welfare request amount is ₹500.");
      return;
    }
    if (summary.trim().length < 10) {
      setWelfareError("Please describe your requirement clearly (at least 10 characters).");
      return;
    }

    setSubmittingWelfare(true);
    const res = await mutatePlatform("submit_welfare", {
      studentName: studentName.trim(),
      memberId: memberId.trim(),
      category,
      amountRequestedInr: amount,
      urgency,
      summary: summary.trim(),
      privateConfidential,
    });
    setSubmittingWelfare(false);

    if (!res.ok) {
      setWelfareError(res.error || "Unable to submit welfare request.");
      return;
    }

    const reqItem = res.data?.welfareRequest as WelfareRequest | undefined;
    if (reqItem) {
      setCreatedWelfare(reqItem);
      setTrackerQuery(reqItem.id);
      setSummary("");
      notify(`Confidential welfare case ${reqItem.id} logged with Welfare Committee.`);
    }
  };

  const handleDonorRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setDonorError(null);

    if (donorFullName.trim().length < 2) {
      setDonorError("Please enter full name (minimum 2 characters).");
      return;
    }
    if (!donorEmail.includes("@")) {
      setDonorError("Please enter a valid email address.");
      return;
    }
    if (donorPhone.trim().length < 8) {
      setDonorError("Please enter a valid phone number (minimum 8 digits).");
      return;
    }
    if (donorCity.trim().length < 2 || donorState.trim().length < 2) {
      setDonorError("Please enter your city and state.");
      return;
    }
    if (!donorConsent) {
      setDonorError("Please confirm voluntary consent to join the emergency blood donor roster.");
      return;
    }

    setRegisteringDonor(true);
    const res = await mutatePlatform("register_member", {
      fullName: donorFullName.trim(),
      email: donorEmail.trim(),
      phone: donorPhone.trim(),
      city: donorCity.trim(),
      state: donorState.trim(),
      batchYear: donorBatch.trim() || "2026",
      department: donorDept.trim() || "Engineering",
      qualification: "B.Tech / Association Volunteer",
      occupation: "Voluntary Member & Blood Donor",
      organization: "ECA Meena Welfare Network",
      designation: "Emergency Help Volunteer",
      professionGroup: "Student",
      category: "Student Member",
      skills: ["Emergency Blood Donor", "Student Welfare Volunteer"],
      isMentor: false,
      isBloodDonor: true,
      bloodGroup: donorBloodGroup,
      privacyPublicDirectory: true,
      bio: `Registered voluntary ${donorBloodGroup} blood donor & emergency support volunteer in ${donorCity.trim()}.`,
    });
    setRegisteringDonor(false);

    if (!res.ok) {
      setDonorError(res.error || "Could not register donor profile.");
      return;
    }

    const member = res.data?.member as Member | undefined;
    if (member) {
      setRegisteredDonor(member);
      setDonorFullName("");
      setDonorEmail("");
      setDonorPhone("");
      notify(`Registered ${member.fullName} (${member.id}) in Emergency Blood Donor Network.`);
    }
  };

  return (
    <div className="bg-ivory text-navy">
      {/* 1. Hero Section */}
      <section className="relative bg-navy hero-3d-grid text-ivory border-b-4 border-gold overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full badge-gold-on-navy text-xs font-semibold tracking-[0.16em] uppercase">
                <HeartHandshake className="w-4 h-4 text-gold" />
                <span>{wt.badge}</span>
              </div>
              <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-tight text-ivory">
                {wt.headline}
              </h1>
              <p className="text-sm sm:text-base text-ivory/80 max-w-xl">
                {wt.subtext}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href="#welfare-form"
                  className="btn-gold px-5 py-3 rounded-md text-sm inline-flex items-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  {wt.ctaSubmit}
                </a>
                <a
                  href="#request-tracker"
                  className="btn-outline-ivory px-5 py-3 rounded-md text-sm inline-flex items-center gap-2"
                >
                  <Search className="w-4 h-4 text-gold" />
                  {wt.ctaTrack}
                </a>
                <a
                  href="#women-empowerment"
                  className="btn-outline-ivory px-5 py-3 rounded-md text-sm inline-flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-gold" />
                  {wt.ctaWomen}
                </a>
                <a
                  href="#blood-donor-network"
                  className="btn-outline-ivory px-5 py-3 rounded-md text-sm inline-flex items-center gap-2"
                >
                  <Droplets className="w-4 h-4 text-gold" />
                  {wt.ctaBlood}
                </a>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-2xl bg-navy-deep border border-gold/45 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">
                    Welfare & Emergency Desk
                  </span>
                  <ShieldCheck className="w-5 h-5 text-gold" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-ivory/5 border border-ivory/15">
                    <p className="text-xs text-ivory/70">Active Cases</p>
                    <p className="text-2xl font-bold text-ivory mt-1">
                      {db.welfareRequests.length}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-ivory/5 border border-ivory/15">
                    <p className="text-xs text-ivory/70">Verified Donors</p>
                    <p className="text-2xl font-bold text-gold mt-1">
                      {db.members.filter((m) => m.status === "Approved" && m.isBloodDonor).length}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-ivory/5 border border-ivory/15">
                    <p className="text-xs text-ivory/70">Women Mentors</p>
                    <p className="text-2xl font-bold text-ivory mt-1">{womenMentorsCount}+</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-ivory/5 border border-ivory/15">
                    <p className="text-xs text-ivory/70">Privacy Mode</p>
                    <p className="text-sm font-bold text-gold mt-2">Committee-Only</p>
                  </div>
                </div>
                <p className="text-xs text-ivory/75 border-t border-ivory/15 pt-3 leading-relaxed">
                  All student hardship disclosures are masked in public trackers and accessible only
                  to authorized Welfare Committee officers.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Confidential Student Welfare Request Form + 3. Live Request Tracking Lookup */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Confidential Student Welfare Request Form */}
          <div id="welfare-form" className="lg:col-span-6 rounded-2xl card-ivory-elevated p-6 sm:p-8">
            <div className="border-b border-navy/15 pb-4 mb-5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                <Lock className="w-4 h-4" />
                <span>Confidential Welfare Intake</span>
              </div>
              <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                Submit Student Welfare Request
              </h2>
              <p className="text-xs sm:text-sm text-navy/75 mt-1">
                Covers exam fees, hostel relief, laptop support, medical emergencies, and women
                empowerment assistance.
              </p>
            </div>

            {createdWelfare && (
              <div className="mb-5 p-4 rounded-xl bg-navy text-ivory border border-gold space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gold uppercase tracking-wider">
                    <CheckCircle2 className="w-4 h-4" />
                    Request Logged Confidentially
                  </span>
                  <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-gold text-navy font-bold">
                    {createdWelfare.id}
                  </span>
                </div>
                <p className="text-xs text-ivory/85">
                  Category: <strong>{createdWelfare.category}</strong> ·{" "}
                  {formatInr(createdWelfare.amountRequestedInr)} ({createdWelfare.urgency})
                </p>
                <p className="text-[11px] text-ivory/70">
                  Assigned to {createdWelfare.assignedMember}. Track live progress on the right using{" "}
                  <span className="font-mono text-gold">{createdWelfare.id}</span>.
                </p>
              </div>
            )}

            {welfareError && (
              <div className="mb-4 p-3.5 rounded-xl bg-navy text-ivory border border-gold text-xs flex items-center gap-2">
                <XCircle className="w-4 h-4 text-gold shrink-0" />
                <span>{welfareError}</span>
              </div>
            )}

            <form onSubmit={handleWelfareSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="welfare-student-name"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                  >
                    Student Full Name
                  </label>
                  <input
                    id="welfare-student-name"
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Rohitash Meena"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label
                    htmlFor="welfare-member-id"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                  >
                    Member / Student ID
                  </label>
                  <input
                    id="welfare-member-id"
                    type="text"
                    required
                    value={memberId}
                    onChange={(e) => setMemberId(e.target.value)}
                    placeholder="e.g. SGM-2022-0449"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/25 text-navy text-sm font-mono focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="welfare-category"
                  className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                >
                  Assistance Category
                </label>
                <select
                  id="welfare-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as WelfareCategory)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/25 text-navy text-sm font-medium focus:outline-none focus:border-gold"
                >
                  {WELFARE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="welfare-amount"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                  >
                    Amount Requested (₹ · Min 500)
                  </label>
                  <input
                    id="welfare-amount"
                    type="number"
                    min={500}
                    step={500}
                    required
                    value={amountRequestedInr}
                    onChange={(e) => setAmountRequestedInr(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/25 text-navy text-sm font-semibold focus:outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5">
                    Urgency Level
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["Standard", "Priority", "Urgent"] as WelfareUrgency[]).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUrgency(u)}
                        className={`py-2.5 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          urgency === u
                            ? "bg-navy text-gold border-gold"
                            : "bg-ivory text-navy border-navy/20 hover:border-navy/45"
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="welfare-summary"
                  className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                >
                  Situation Summary (Min 10 characters)
                </label>
                <textarea
                  id="welfare-summary"
                  rows={3}
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Explain the academic or emergency requirement, timeline/deadline, and any supporting context..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                />
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-ivory border border-navy/15 cursor-pointer">
                <input
                  type="checkbox"
                  checked={privateConfidential}
                  onChange={(e) => setPrivateConfidential(e.target.checked)}
                  className="mt-0.5 accent-gold w-4 h-4 shrink-0"
                />
                <span className="text-xs text-navy/85 leading-relaxed">
                  <strong className="text-navy">Keep Case Private & Confidential:</strong> Mask my
                  full name in public tracking queues and restrict details strictly to the Welfare
                  Committee.
                </span>
              </label>

              <button
                type="submit"
                disabled={submittingWelfare}
                className="btn-navy w-full py-3 rounded-lg text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-gold" />
                {submittingWelfare ? "Encrypting & Logging..." : "Submit Confidential Request"}
              </button>
            </form>
          </div>

          {/* Live Request Tracking Lookup & Pipeline */}
          <div id="request-tracker" className="lg:col-span-6 rounded-2xl card-ivory p-6 sm:p-8 space-y-5">
            <div className="border-b border-navy/15 pb-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                <Activity className="w-4 h-4" />
                <span>Live Request Tracking Lookup</span>
              </div>
              <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                Masked Status Pipeline
              </h2>
              <p className="text-xs sm:text-sm text-navy/75 mt-1">
                Search by Request ID (e.g. <span className="font-mono font-semibold">WLF-2026-112</span>)
                or Member ID. Confidential cases show masked initials for privacy.
              </p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-navy/55 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={trackerQuery}
                onChange={(e) => setTrackerQuery(e.target.value)}
                placeholder="Enter Request ID (WLF-2026-...) or Member ID..."
                aria-label="Search welfare request by ID or Member ID"
                className="w-full pl-10 pr-20 py-2.5 rounded-lg bg-ivory-soft border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
              />
              {trackerQuery && (
                <button
                  type="button"
                  onClick={() => setTrackerQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded text-xs font-semibold text-navy/75 hover:text-navy bg-ivory border border-navy/15 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Stage Legend */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-navy/75 bg-ivory-soft px-3 py-2 rounded-lg border border-navy/10">
              <span className="font-bold text-navy mr-1">Pipeline:</span>
              {PIPELINE_STAGES.map((stage, i) => (
                <React.Fragment key={stage}>
                  <span className="font-medium">{stage}</span>
                  {i < PIPELINE_STAGES.length - 1 && <span className="text-gold-deep">→</span>}
                </React.Fragment>
              ))}
            </div>

            <div className="space-y-4 max-h-[540px] overflow-y-auto pr-1">
              {trackedRequests.length === 0 ? (
                <div className="p-6 rounded-xl bg-ivory-soft border border-navy/15 text-center space-y-2">
                  <p className="text-sm font-semibold text-navy">No matching welfare case found.</p>
                  <p className="text-xs text-navy/70">
                    Try searching <span className="font-mono">WLF-2026-112</span> or clear the
                    filter to inspect anonymized active cases.
                  </p>
                </div>
              ) : (
                trackedRequests.map((req) => {
                  const stageIndex = PIPELINE_STAGES.indexOf(req.status);
                  const displayName = req.privateConfidential
                    ? `${maskName(req.studentName)} (Confidential)`
                    : req.studentName;

                  return (
                    <div
                      key={req.id}
                      className="p-4 rounded-xl bg-ivory-soft border border-navy/15 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-navy bg-gold/25 border border-gold/60 px-2 py-0.5 rounded">
                              {req.id}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-navy text-ivory text-[10px] font-semibold">
                              {req.urgency}
                            </span>
                            {req.privateConfidential && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-navy/70">
                                <Lock className="w-3 h-3 text-gold-deep" />
                                Masked
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-bold text-navy mt-1.5">{req.category}</p>
                          <p className="text-xs text-navy/75">
                            Applicant: <strong className="text-navy">{displayName}</strong> ·{" "}
                            <span className="font-mono">{req.memberId}</span>
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-sm font-bold text-navy">
                            {formatInr(req.amountRequestedInr)}
                          </p>
                          <p className="text-[11px] text-navy/65">{req.submittedAt}</p>
                        </div>
                      </div>

                      {/* 5-step Visual Pipeline */}
                      <div className="pt-1">
                        <div className="grid grid-cols-5 gap-1.5">
                          {PIPELINE_STAGES.map((stage, idx) => {
                            const completed = idx <= stageIndex;
                            const isCurrent = idx === stageIndex;
                            return (
                              <div key={stage} className="space-y-1">
                                <div
                                  className={`h-2 rounded-full transition-colors ${
                                    isCurrent
                                      ? "bg-gold"
                                      : completed
                                      ? "bg-navy"
                                      : "bg-navy/15"
                                  }`}
                                />
                                <p
                                  className={`text-[10px] truncate text-center ${
                                    isCurrent
                                      ? "font-bold text-navy"
                                      : completed
                                      ? "font-semibold text-navy/80"
                                      : "text-navy/50"
                                  }`}
                                >
                                  {stage}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-navy/70 pt-2 border-t border-navy/10">
                        <span>Handler: {req.assignedMember}</span>
                        <span className="font-semibold text-navy">Stage: {req.status}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Women & Girls Empowerment Wing */}
      <section
        id="women-empowerment"
        className="bg-navy text-ivory border-y-4 border-gold py-14"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full badge-gold-on-navy text-xs font-semibold uppercase tracking-[0.16em]">
                <Sparkles className="w-3.5 h-3.5 text-gold" />
                <span>Women & Girls Empowerment Wing</span>
              </div>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-ivory">
                Advancing Women in STEM, Leadership & Entrepreneurship
              </h2>
              <p className="text-sm sm:text-base text-ivory/75">
                Dedicated scholarships, founder mentorship, and a confidential safety & guidance
                desk built to help female students and alumni thrive without barriers.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSelectWomenEmpowermentAssist}
              className="btn-gold px-5 py-3 rounded-lg text-sm inline-flex items-center gap-2 shrink-0 cursor-pointer"
            >
              Request Direct Women&apos;s Wing Assistance
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Program 1: Girls' STEM Fellowships */}
            <div className="rounded-2xl bg-navy-deep border border-gold/40 p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-gold/15 border border-gold/40 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-gold" />
                </div>
                <h3 className="font-editorial text-xl font-bold text-ivory">
                  Girls&apos; STEM Fellowships
                </h3>
                <p className="text-xs sm:text-sm text-ivory/75 leading-relaxed">
                  Under the Savitribai Girls STEM Empowerment Fellowship (₹30,000/yr), female B.Tech
                  and STEM researchers receive fee relief, certification grants, and 1-on-1 pairing
                  with senior women engineers.
                </p>
              </div>
              <div className="pt-4 border-t border-ivory/15 flex items-center justify-between text-xs">
                <span className="text-gold font-semibold">15 Dedicated Seats</span>
                <Link
                  href="/education#eligibility-finder"
                  className="text-ivory font-semibold hover:text-gold underline underline-offset-4"
                >
                  Check Fellowship Match →
                </Link>
              </div>
            </div>

            {/* Program 2: Women Entrepreneurship Support */}
            <div className="rounded-2xl bg-navy-deep border border-gold/40 p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-gold/15 border border-gold/40 flex items-center justify-center">
                  <Briefcase className="w-5 h-5 text-gold" />
                </div>
                <h3 className="font-editorial text-xl font-bold text-ivory">
                  Women Entrepreneurship Support
                </h3>
                <p className="text-xs sm:text-sm text-ivory/75 leading-relaxed">
                  Practical guidance on MSME registration, seed micro-grants, AgriTech/EdTech
                  compliance, and business plan clinics led by verified women founders and
                  alumni executives.
                </p>
              </div>
              <div className="pt-4 border-t border-ivory/15 flex items-center justify-between text-xs">
                <span className="text-gold font-semibold">MSME & Founder Clinics</span>
                <button
                  type="button"
                  onClick={handleSelectWomenEmpowermentAssist}
                  className="text-ivory font-semibold hover:text-gold underline underline-offset-4 cursor-pointer"
                >
                  Apply for Support →
                </button>
              </div>
            </div>

            {/* Program 3: Safety & Guidance Desk */}
            <div className="rounded-2xl bg-navy-deep border border-gold/40 p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-gold/15 border border-gold/40 flex items-center justify-center">
                  <ShieldAlert className="w-5 h-5 text-gold" />
                </div>
                <h3 className="font-editorial text-xl font-bold text-ivory">
                  Safety & Guidance Desk
                </h3>
                <p className="text-xs sm:text-sm text-ivory/75 leading-relaxed">
                  Confidential peer counseling, safe hostel relocation aid, and rapid committee
                  intervention for female students facing academic, financial, or workplace
                  challenges.
                </p>
              </div>
              <div className="pt-4 border-t border-ivory/15 flex items-center justify-between text-xs">
                <span className="text-gold font-semibold">100% Confidential Escalation</span>
                <button
                  type="button"
                  onClick={handleSelectWomenEmpowermentAssist}
                  className="text-ivory font-semibold hover:text-gold underline underline-offset-4 cursor-pointer"
                >
                  Reach Guidance Desk →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Social Responsibility & Voluntary Blood Donor / Emergency Help Network */}
      <section id="blood-donor-network" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              <Droplets className="w-4 h-4" />
              <span>Social Responsibility & Emergency Help</span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy">
              Voluntary Blood Donor & Emergency Response Network
            </h2>
            <p className="text-sm text-navy/75 max-w-2xl">
              Verified alumni and student volunteers ready to respond to urgent medical and blood
              requirements across Rajasthan and major Indian cities.
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-navy text-ivory border border-gold/50 text-xs flex items-center gap-2 shrink-0">
            <Lock className="w-4 h-4 text-gold shrink-0" />
            <span>
              <strong>Privacy Notice:</strong> Donor phone & email are shared only after authorized
              Welfare Committee verification.
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Donor Directory */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl card-ivory p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label
                    htmlFor="donor-city-filter"
                    className="block text-[11px] font-bold uppercase tracking-wider text-navy/75 mb-1"
                  >
                    Filter by City or State
                  </label>
                  <input
                    id="donor-city-filter"
                    type="text"
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                    placeholder="e.g. Ajmer, Jaipur, Bengaluru..."
                    className="w-full px-3.5 py-2 rounded-lg bg-ivory-soft border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                  />
                </div>
                <div className="sm:w-48">
                  <label
                    htmlFor="donor-group-filter"
                    className="block text-[11px] font-bold uppercase tracking-wider text-navy/75 mb-1"
                  >
                    Blood Group
                  </label>
                  <select
                    id="donor-group-filter"
                    value={bloodGroupFilter}
                    onChange={(e) => setBloodGroupFilter(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-ivory-soft border border-navy/25 text-navy text-sm font-semibold focus:outline-none focus:border-gold"
                  >
                    <option value="All">All Groups</option>
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {bloodDonors.length === 0 ? (
                  <div className="sm:col-span-2 p-6 rounded-xl bg-ivory-soft border border-navy/15 text-center text-sm text-navy/75">
                    No voluntary donors match the selected blood group or city filter.
                  </div>
                ) : (
                  bloodDonors.map((donor) => (
                    <div
                      key={donor.id}
                      className="p-4 rounded-xl bg-ivory-soft border border-navy/15 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-navy">{donor.fullName}</p>
                          <p className="text-xs text-navy/75">
                            {donor.city}, {donor.state}
                          </p>
                          <p className="text-[11px] font-mono text-navy/65 mt-0.5">
                            {donor.id} · Batch {donor.batchYear}
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-lg bg-navy text-gold font-bold text-sm border border-gold/50 shrink-0">
                          {donor.bloodGroup ?? "Donor"}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-lg bg-ivory border border-navy/10 text-[11px] text-navy/75 flex items-center justify-between gap-2">
                        <span className="font-mono">{maskPhone(donor.phone)}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-navy">
                          <UserCheck className="w-3.5 h-3.5 text-gold-deep" />
                          {donor.status}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          notify(
                            `Verification request logged for ${donor.bloodGroup ?? "Blood"} donor (${donor.city}). Welfare Coordinator will share verified contact shortly.`
                          )
                        }
                        className="btn-outline-navy w-full py-2 rounded-lg text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PhoneCall className="w-3.5 h-3.5 text-gold-deep" />
                        Request Authorized Contact
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Quick Volunteer / Blood Donor Registration Form */}
          <div className="lg:col-span-5 rounded-2xl card-ivory-elevated p-6 space-y-4">
            <div className="border-b border-navy/15 pb-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                <UserPlus className="w-4 h-4" />
                <span>Join Emergency Help Roster</span>
              </div>
              <h3 className="font-editorial text-xl font-bold text-navy mt-1">
                Quick Volunteer & Blood Donor Sign-Up
              </h3>
              <p className="text-xs text-navy/75 mt-1">
                Register as a voluntary blood donor and emergency responder. Your contact stays
                protected behind committee verification.
              </p>
            </div>

            {registeredDonor && (
              <div className="p-3.5 rounded-xl bg-navy text-ivory border border-gold text-xs space-y-1">
                <p className="font-bold text-gold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Added to Voluntary Donor Roster!
                </p>
                <p>
                  {registeredDonor.fullName} ({registeredDonor.bloodGroup}) · Member ID:{" "}
                  <span className="font-mono text-gold">{registeredDonor.id}</span>
                </p>
              </div>
            )}

            {donorError && (
              <div className="p-3 rounded-xl bg-navy text-ivory border border-gold text-xs flex items-center gap-2">
                <XCircle className="w-4 h-4 text-gold shrink-0" />
                <span>{donorError}</span>
              </div>
            )}

            <form onSubmit={handleDonorRegister} className="space-y-3.5">
              <div>
                <label
                  htmlFor="donor-name"
                  className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                >
                  Full Name
                </label>
                <input
                  id="donor-name"
                  type="text"
                  required
                  value={donorFullName}
                  onChange={(e) => setDonorFullName(e.target.value)}
                  placeholder="e.g. Kavita Meena"
                  className="w-full px-3.5 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="donor-email"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    id="donor-email"
                    type="email"
                    required
                    value={donorEmail}
                    onChange={(e) => setDonorEmail(e.target.value)}
                    placeholder="name@ecameena.org"
                    className="w-full px-3.5 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label
                    htmlFor="donor-phone"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                  >
                    Mobile Number
                  </label>
                  <input
                    id="donor-phone"
                    type="tel"
                    required
                    value={donorPhone}
                    onChange={(e) => setDonorPhone(e.target.value)}
                    placeholder="+91 98290 00000"
                    className="w-full px-3.5 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="donor-blood-group"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                  >
                    Blood Group
                  </label>
                  <select
                    id="donor-blood-group"
                    value={donorBloodGroup}
                    onChange={(e) => setDonorBloodGroup(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm font-semibold focus:outline-none focus:border-gold"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="donor-city"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                  >
                    City
                  </label>
                  <input
                    id="donor-city"
                    type="text"
                    required
                    value={donorCity}
                    onChange={(e) => setDonorCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label
                    htmlFor="donor-state"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                  >
                    State
                  </label>
                  <input
                    id="donor-state"
                    type="text"
                    required
                    value={donorState}
                    onChange={(e) => setDonorState(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="donor-batch"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                  >
                    Batch Year
                  </label>
                  <input
                    id="donor-batch"
                    type="text"
                    required
                    value={donorBatch}
                    onChange={(e) => setDonorBatch(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label
                    htmlFor="donor-dept"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                  >
                    Department / Stream
                  </label>
                  <input
                    id="donor-dept"
                    type="text"
                    required
                    value={donorDept}
                    onChange={(e) => setDonorDept(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-ivory border border-navy/15 cursor-pointer">
                <input
                  type="checkbox"
                  checked={donorConsent}
                  onChange={(e) => setDonorConsent(e.target.checked)}
                  className="mt-0.5 accent-gold w-4 h-4 shrink-0"
                />
                <span className="text-xs text-navy/85 leading-relaxed">
                  I voluntarily consent to be listed in the ECA Meena Emergency Blood Donor Network
                  with committee-verified contact sharing.
                </span>
              </label>

              <button
                type="submit"
                disabled={registeringDonor}
                className="btn-gold w-full py-2.5 rounded-lg text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <Users className="w-4 h-4" />
                {registeringDonor ? "Registering Volunteer..." : "Register as Blood Donor"}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 6. Urgent Blood Request Board */}
      <section id="blood-requests" className="max-w-7xl mx-auto px-4 sm:px-6 pb-14 space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
            <Droplets className="w-4 h-4" />
            <span>Urgent Need Right Now</span>
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy">
            Live Blood Request Board
          </h2>
          <p className="text-sm text-navy/75 max-w-2xl">
            Beyond the voluntary donor directory above, post a real-time urgent blood requirement
            here — matching registered donors are notified automatically, and any alumnus can
            respond or broadcast the alert further.
          </p>
        </div>

        <BloodRequestBoard />
      </section>
    </div>
  );
}
