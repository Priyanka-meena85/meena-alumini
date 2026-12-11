"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  FileText,
  Filter,
  GraduationCap,
  HelpCircle,
  IndianRupee,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  XCircle,
  ArrowRight,
  Calendar,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { ScholarshipApplication, ScholarshipProgram } from "@/lib/types";

type FinderCategory = "All" | "B.Tech" | "Women in STEM" | "Competitive Exam";
type ResourceCategory =
  | "All"
  | "GATE & Engineering"
  | "UPSC / RPSC / RAS"
  | "Programming & Interviews"
  | "Previous Year Papers";

interface LearningResource {
  id: string;
  title: string;
  category: Exclude<ResourceCategory, "All">;
  format: string;
  targetAudience: string;
  verifiedSource: string;
  summary: string;
  highlights: string[];
}

interface QuizQuestion {
  id: string;
  track: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const LEARNING_RESOURCES: LearningResource[] = [
  {
    id: "RES-GATE-01",
    title: "GATE CS, EE & Civil Core Formula & PYQ Compendium",
    category: "GATE & Engineering",
    format: "Annotated Study Pack (PDF Index)",
    targetAudience: "B.Tech 3rd & Final Year",
    verifiedSource: "Alumni GATE Rankers Desk · Open-Access Syllabus",
    summary:
      "Topic-wise weightage matrix, standard reference textbook chapters, and 12-week revision timetable curated by ECA Meena M.Tech/PSU alumni.",
    highlights: [
      "Engineering Mathematics & General Aptitude high-yield notes",
      "Subject-wise standard textbook chapter map (non-copyrighted)",
      "Weekly mock-test analysis template for accuracy tracking",
    ],
  },
  {
    id: "RES-GATE-02",
    title: "PSU Technical Interview & GD Readiness Dossier",
    category: "GATE & Engineering",
    format: "Interview Question Bank",
    targetAudience: "Final Year & Graduates",
    verifiedSource: "PSU Executive Engineers Panel",
    summary:
      "Real technical panel questions across Electrical, Mechanical, Civil, and CS streams for PowerGrid, IOCL, NTPC, and State JEN/AEn interviews.",
    highlights: [
      "Core engineering fundamentals asked in PSU panels",
      "B.Tech final-year project defense checklist",
      "HR & situational integrity response framework",
    ],
  },
  {
    id: "RES-UPSC-01",
    title: "UPSC CSE & RPSC RAS Integrated Prelims-Mains Roadmap",
    category: "UPSC / RPSC / RAS",
    format: "Structured Study Blueprint",
    targetAudience: "Engineering Graduates & Aspirants",
    verifiedSource: "RAS & Civil Services Mentors Wing",
    summary:
      "Transition guide for engineering graduates preparing for Rajasthan Administrative Services (RAS) and UPSC Civil Services alongside graduation.",
    highlights: [
      "Verified NCERT & Rajasthan Board foundational booklist",
      "Daily answer-writing rubric for GS & Essay papers",
      "Optional subject selection matrix for B.Tech backgrounds",
    ],
  },
  {
    id: "RES-UPSC-02",
    title: "RPSC Assistant Engineer (AEn) & State Technical Exam Digest",
    category: "UPSC / RPSC / RAS",
    format: "Exam Pattern & GK Brief",
    targetAudience: "Civil, Mechanical & Electrical",
    verifiedSource: "Govt. Engineering Officers Cell",
    summary:
      "Complete Paper-I (General Knowledge & Rajasthan Polity/Geography) and Paper-II technical syllabus decomposition with time-blocking plans.",
    highlights: [
      "Rajasthan history, culture, and economy quick-reference tables",
      "Technical conventional mains answer presentation standards",
      "Notification & document verification checklist",
    ],
  },
  {
    id: "RES-PROG-01",
    title: "DSA Mastery & Product Engineering Placement Sheet",
    category: "Programming & Interviews",
    format: "90-Problem Curated Tracker",
    targetAudience: "B.Tech 2nd–4th Year",
    verifiedSource: "Alumni Software Architects Guild",
    summary:
      "Pattern-based Data Structures & Algorithms progression paired with OS, DBMS, Computer Networks, and clean TypeScript/System Design drills.",
    highlights: [
      "Arrays, Trees, Graphs, and Dynamic Programming pattern ladder",
      "ATS-verified 1-page engineering resume template",
      "Core CS (DBMS, OS, CN) rapid-fire interview notes",
    ],
  },
  {
    id: "RES-PYP-01",
    title: "Official Previous Year Papers Archive (GATE · RPSC · RTU/ECA)",
    category: "Previous Year Papers",
    format: "Verified Archive (2018–2025)",
    targetAudience: "All Engineering & Exam Aspirants",
    verifiedSource: "Official Public Exam Archives & Library Desk",
    summary:
      "Permission-verified collection of publicly released official question papers and answer keys for university semesters and national/state exams.",
    highlights: [
      "GATE CS / EE / ME / CE official question papers + keys",
      "RPSC RAS Prelims & AEn official public question sets",
      "ECA University semester sample papers & lab viva guides",
    ],
  },
];

const PRACTICE_QUIZ: QuizQuestion[] = [
  {
    id: "Q1",
    track: "GATE / DSA",
    question:
      "What is the worst-case time complexity of searching for an element in a balanced Binary Search Tree (such as an AVL Tree) with n nodes?",
    options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
    correctIndex: 1,
    explanation:
      "An AVL tree keeps height bounded by O(log n) via rotations, guaranteeing O(log n) worst-case lookup, insertion, and deletion.",
  },
  {
    id: "Q2",
    track: "GATE / Engineering",
    question:
      "In a 3-phase balanced star-connected AC system, what is the relationship between line voltage (V_L) and phase voltage (V_ph)?",
    options: ["V_L = V_ph", "V_L = √2 · V_ph", "V_L = √3 · V_ph", "V_L = 3 · V_ph"],
    correctIndex: 2,
    explanation:
      "In a balanced star (Y) connection, line voltage leads phase voltage by 30° and has magnitude V_L = √3 · V_ph.",
  },
  {
    id: "Q3",
    track: "RPSC / RAS",
    question:
      "Which Constitutional Amendment introduced the Panchayati Raj institutional framework (Part IX) in India?",
    options: [
      "42nd Amendment Act",
      "52nd Amendment Act",
      "73rd Amendment Act",
      "86th Amendment Act",
    ],
    correctIndex: 2,
    explanation:
      "The 73rd Constitutional Amendment Act, 1992 added Part IX and the Eleventh Schedule to strengthen rural local self-governance.",
  },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function EducationPage() {
  const { db, language, session, activeMemberId, mutatePlatform, notify } = usePlatform();

  // Smart Scholarship Eligibility Finder State
  const [finderPercentage, setFinderPercentage] = useState<string>("76");
  const [finderIncome, setFinderIncome] = useState<string>("280000");
  const [finderCategory, setFinderCategory] = useState<FinderCategory>("All");

  // Application Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedScholarshipId, setSelectedScholarshipId] = useState<string>(
    db.scholarships[0]?.id ?? "SCH-MERIT-2026"
  );
  const [studentName, setStudentName] = useState<string>("Rohitash Meena");
  const [memberId, setMemberId] = useState<string>(activeMemberId || "SGM-2022-0449");
  const [batchOrYear, setBatchOrYear] = useState<string>("2027 (3rd Year CSE)");
  const [appPercentage, setAppPercentage] = useState<string>("76");
  const [appIncome, setAppIncome] = useState<string>("280000");
  const [statement, setStatement] = useState<string>("");
  const [selectedDocNames, setSelectedDocNames] = useState<string[]>([]);
  const [selectedDocUrls, setSelectedDocUrls] = useState<string[]>([]);
  const [uploadingDocs, setUploadingDocs] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedReceipt, setSubmittedReceipt] = useState<ScholarshipApplication | null>(null);

  // Learning Centre State
  const [resourceTab, setResourceTab] = useState<ResourceCategory>("All");
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizChecked, setQuizChecked] = useState(false);

  const parsedPct = Number(finderPercentage) || 0;
  const parsedIncome = Number(finderIncome) || 0;

  const isScholarshipMatch = (sch: ScholarshipProgram): boolean => {
    const meetsAcademic = parsedPct >= sch.minPercentage;
    const meetsIncome = parsedIncome <= sch.maxFamilyIncomeInr;
    if (!meetsAcademic || !meetsIncome) return false;

    if (finderCategory === "All") return true;
    if (finderCategory === "B.Tech") {
      return sch.eligibleLevels.some((lvl) => lvl.toLowerCase().includes("b.tech"));
    }
    if (finderCategory === "Women in STEM") {
      return (
        sch.category === "Girls Empowerment" ||
        sch.eligibleLevels.some(
          (lvl) => lvl.toLowerCase().includes("women") || lvl.toLowerCase().includes("stem")
        )
      );
    }
    if (finderCategory === "Competitive Exam") {
      return sch.category === "Competitive Exam";
    }
    return true;
  };

  const matchedIds = useMemo(() => {
    return new Set(db.scholarships.filter(isScholarshipMatch).map((s) => s.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db.scholarships, parsedPct, parsedIncome, finderCategory]);

  const filteredResources = useMemo(() => {
    if (resourceTab === "All") return LEARNING_RESOURCES;
    return LEARNING_RESOURCES.filter((r) => r.category === resourceTab);
  }, [resourceTab]);

  const quizScore = useMemo(() => {
    return PRACTICE_QUIZ.reduce((acc, q) => {
      return acc + (quizAnswers[q.id] === q.correctIndex ? 1 : 0);
    }, 0);
  }, [quizAnswers]);

  const openApplyModal = (schId?: string, prefillFromFinder = true) => {
    const targetId = schId || Array.from(matchedIds)[0] || db.scholarships[0]?.id || "";
    setSelectedScholarshipId(targetId);
    setSubmittedReceipt(null);
    setFormError(null);
    if (prefillFromFinder) {
      setAppPercentage(finderPercentage);
      setAppIncome(finderIncome);
      if (finderCategory === "Women in STEM") {
        setBatchOrYear("B.Tech STEM Scholar");
      } else if (finderCategory === "Competitive Exam") {
        setBatchOrYear("Final Year / GATE-RAS Aspirant");
      }
    }
    const activeMember = db.members.find((m) => m.id === activeMemberId);
    if (activeMember) {
      setStudentName(activeMember.fullName);
      setMemberId(activeMember.id);
    }
    setModalOpen(true);
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const pct = Number(appPercentage);
    const inc = Number(appIncome);

    if (studentName.trim().length < 2) {
      setFormError("Please enter the applicant's full name (at least 2 characters).");
      return;
    }
    if (memberId.trim().length < 2) {
      setFormError("Please provide a valid Member or Student ID.");
      return;
    }
    if (batchOrYear.trim().length < 2) {
      setFormError("Please specify your current batch or academic year.");
      return;
    }
    if (Number.isNaN(pct) || pct < 0 || pct > 100) {
      setFormError("Academic percentage must be between 0 and 100.");
      return;
    }
    if (Number.isNaN(inc) || inc < 0) {
      setFormError("Annual family income must be 0 or greater.");
      return;
    }
    if (statement.trim().length < 10) {
      setFormError("Please write a brief statement of purpose (at least 10 characters).");
      return;
    }

    setSubmitting(true);
    const res = await mutatePlatform("apply_scholarship", {
      scholarshipId: selectedScholarshipId,
      studentName: studentName.trim(),
      memberId: memberId.trim(),
      batchOrYear: batchOrYear.trim(),
      percentage: pct,
      familyIncomeInr: inc,
      statement: statement.trim(),
      documentsUploaded: selectedDocNames.length > 0 ? selectedDocNames : undefined,
      documentUrls: selectedDocUrls.length > 0 ? selectedDocUrls : undefined,
    });
    setSubmitting(false);

    if (!res.ok) {
      setFormError(res.error || "Unable to submit application. Please verify your inputs.");
      return;
    }

    const app = res.data?.application as ScholarshipApplication | undefined;
    if (app) {
      setSubmittedReceipt(app);
      setStatement("");
      setSelectedDocNames([]);
      setSelectedDocUrls([]);
      notify(`Scholarship application submitted · Receipt ${app.receiptCode}`);
    }
  };

  const handleDownloadReceipt = (receipt: ScholarshipApplication) => {
    const content = [
      "ECA MEENA EDUCATIONAL & WELFARE ASSOCIATION",
      "OFFICIAL SCHOLARSHIP APPLICATION RECEIPT",
      "============================================",
      `Receipt Code     : ${receipt.receiptCode}`,
      `Application ID   : ${receipt.id}`,
      `Program          : ${receipt.scholarshipTitle}`,
      `Applicant Name   : ${receipt.studentName}`,
      `Member ID        : ${receipt.memberId}`,
      `Batch / Year     : ${receipt.batchOrYear}`,
      `Percentage       : ${receipt.percentage}%`,
      `Family Income    : ${formatInr(receipt.familyIncomeInr)} / year`,
      `Status           : ${receipt.status}`,
      `Submitted Date   : ${receipt.submittedAt}`,
      `Documents Logged : ${receipt.documentsUploaded.join(", ")}`,
      "============================================",
      "Keep this receipt code for Education Committee verification.",
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${receipt.receiptCode}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-ivory text-navy">
      {/* 1. Hero Section */}
      <section className="relative bg-navy hero-3d-grid text-ivory border-b-4 border-gold overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full badge-gold-on-navy text-xs font-semibold tracking-[0.16em] uppercase">
                <GraduationCap className="w-4 h-4 text-gold" />
                <span>Scholarships &amp; Study Tracks</span>
              </div>
              <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-tight text-ivory">
                {language === "hi"
                  ? "शिक्षा, छात्रवृत्ति एवं अध्ययन केंद्र"
                  : "Education, Scholarships & Learning Hub"}
              </h1>
              <p className="text-sm sm:text-base text-ivory/80 max-w-xl">
                {language === "hi"
                  ? "मेधा एवं आवश्यकता छात्रवृत्ति पात्रता जांचें, ऑनलाइन आवेदन करें और GATE, RAS व करियर तैयारी संसाधन प्राप्त करें।"
                  : "Check eligibility in seconds, apply online, and access GATE, RAS & placement prep tracks."}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href="#eligibility-finder"
                  className="btn-gold px-5 py-3 rounded-md text-sm inline-flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  Check Scholarship Eligibility
                </a>
                <a
                  href="#scholarships-grid"
                  className="btn-outline-ivory px-5 py-3 rounded-md text-sm inline-flex items-center gap-2"
                >
                  <Award className="w-4 h-4 text-gold" />
                  Browse {db.scholarships.length} Programs
                </a>
                <a
                  href="#learning-centre"
                  className="btn-outline-ivory px-5 py-3 rounded-md text-sm inline-flex items-center gap-2"
                >
                  <BookOpen className="w-4 h-4 text-gold" />
                  Learning Centre & Quiz
                </a>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-2xl bg-navy-deep border border-gold/45 p-6 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">
                  Live Academic Cycle · 2026–27
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-ivory/5 border border-ivory/15">
                    <p className="text-xs text-ivory/70">Open Programs</p>
                    <p className="text-2xl font-bold text-ivory mt-1">{db.scholarships.length}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-ivory/5 border border-ivory/15">
                    <p className="text-xs text-ivory/70">Available Seats</p>
                    <p className="text-2xl font-bold text-gold mt-1">
                      {db.scholarships.reduce((sum, s) => sum + s.seatsAvailable, 0)}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-ivory/5 border border-ivory/15">
                    <p className="text-xs text-ivory/70">Applications Logged</p>
                    <p className="text-2xl font-bold text-ivory mt-1">
                      {db.scholarshipApplications.length}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-ivory/5 border border-ivory/15">
                    <p className="text-xs text-ivory/70">Max Grant</p>
                    <p className="text-2xl font-bold text-gold mt-1">₹35,000</p>
                  </div>
                </div>
                <div className="pt-2 border-t border-ivory/15 flex items-center justify-between text-xs text-ivory/75">
                  <span>Committee-verified disbursement</span>
                  <Link href="/welfare" className="text-gold font-semibold hover:underline">
                    Need urgent aid? →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Smart Scholarship Eligibility Finder */}
      <section id="eligibility-finder" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-2xl card-ivory-elevated p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-navy/15 pb-5">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                <Compass className="w-4 h-4" />
                <span>Smart Scholarship Eligibility Finder</span>
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
                Match Your Academic Profile Instantly
              </h2>
              <p className="text-sm text-navy/75 mt-1">
                Enter your latest percentage, annual family income, and track. Matching grants below
                receive an <span className="font-semibold text-navy">Eligible Match</span> Gold badge and
                pre-fill your application.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-3">
              <div className="px-4 py-2.5 rounded-xl bg-navy text-ivory border border-gold/50 text-center">
                <p className="text-[11px] uppercase tracking-wider text-gold font-semibold">
                  Eligible Matches
                </p>
                <p className="text-xl font-bold text-ivory">
                  {matchedIds.size} / {db.scholarships.length}
                </p>
              </div>
              {matchedIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => openApplyModal(Array.from(matchedIds)[0], true)}
                  className="btn-gold px-4 py-3 rounded-lg text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Apply Top Match
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
            {/* Academic Percentage */}
            <div className="p-4 rounded-xl bg-ivory border border-navy/15 space-y-2.5">
              <label
                htmlFor="finder-percentage"
                className="block text-xs font-bold uppercase tracking-wider text-navy/80"
              >
                Academic Percentage (%)
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="finder-percentage"
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  value={finderPercentage}
                  onChange={(e) => setFinderPercentage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/25 text-navy font-semibold text-sm focus:outline-none focus:border-gold"
                />
                <span className="text-sm font-bold text-navy/70">%</span>
              </div>
              <input
                type="range"
                min={45}
                max={100}
                step={1}
                value={Math.min(100, Math.max(45, parsedPct))}
                onChange={(e) => setFinderPercentage(e.target.value)}
                className="w-full accent-gold cursor-pointer"
                aria-label="Academic percentage slider"
              />
              <p className="text-xs text-navy/65">Minimum thresholds across programs start at 60%.</p>
            </div>

            {/* Annual Family Income */}
            <div className="p-4 rounded-xl bg-ivory border border-navy/15 space-y-2.5">
              <label
                htmlFor="finder-income"
                className="block text-xs font-bold uppercase tracking-wider text-navy/80"
              >
                Annual Family Income (INR)
              </label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-navy/60 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="finder-income"
                  type="number"
                  min={0}
                  step={10000}
                  value={finderIncome}
                  onChange={(e) => setFinderIncome(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/25 text-navy font-semibold text-sm focus:outline-none focus:border-gold"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[180000, 300000, 450000, 600000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setFinderIncome(String(preset))}
                    className={`px-2.5 py-1 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                      parsedIncome === preset
                        ? "bg-navy text-ivory border-navy"
                        : "bg-ivory-soft text-navy/80 border-navy/20 hover:border-gold"
                    }`}
                  >
                    ≤ ₹{(preset / 100000).toFixed(1)}L
                  </button>
                ))}
              </div>
            </div>

            {/* Level / Category */}
            <div className="p-4 rounded-xl bg-ivory border border-navy/15 space-y-2.5">
              <span className="block text-xs font-bold uppercase tracking-wider text-navy/80">
                Level / Focus Category
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(["All", "B.Tech", "Women in STEM", "Competitive Exam"] as FinderCategory[]).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFinderCategory(cat)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold border text-left transition-colors cursor-pointer ${
                        finderCategory === cat
                          ? "bg-navy text-gold border-gold"
                          : "bg-ivory-soft text-navy border-navy/20 hover:border-navy/45"
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>
              <p className="text-xs text-navy/65">
                Showing {matchedIds.size} matching {matchedIds.size === 1 ? "program" : "programs"} for{" "}
                <span className="font-semibold text-navy">{parsedPct}%</span> &{" "}
                <span className="font-semibold text-navy">{formatInr(parsedIncome)}</span>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Scholarship Programs Grid */}
      <section id="scholarships-grid" className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              2026–27 Scholarship Portfolio
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
              Available Scholarship & Fellowship Programs
            </h2>
          </div>
          <p className="text-xs text-navy/70">
            All awards are disbursed directly to verified student accounts or institution fee desks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {db.scholarships.map((sch) => {
            const matched = matchedIds.has(sch.id);
            return (
              <article
                key={sch.id}
                className={`rounded-2xl p-6 transition-all flex flex-col justify-between ${
                  matched
                    ? "bg-ivory border-2 border-gold shadow-md"
                    : "card-ivory border border-navy/15"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-navy/8 border border-navy/20 text-navy text-[11px] font-semibold">
                        {sch.category}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                          sch.status === "Closing Soon"
                            ? "bg-gold/20 text-navy border-gold-deep"
                            : "bg-ivory-soft text-navy/80 border-navy/20"
                        }`}
                      >
                        {sch.status}
                      </span>
                    </div>

                    {matched && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gold text-navy text-xs font-bold shadow-xs">
                        <Sparkles className="w-3.5 h-3.5" />
                        Eligible Match
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-editorial text-xl font-bold text-navy">{sch.title}</h3>
                    <p className="text-sm text-navy/75 mt-2 leading-relaxed">{sch.description}</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <div className="p-3 rounded-xl bg-ivory-soft border border-navy/10">
                      <p className="text-[11px] text-navy/65">Award Amount</p>
                      <p className="text-base font-bold text-navy mt-0.5">
                        {formatInr(sch.amountInr)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-ivory-soft border border-navy/10">
                      <p className="text-[11px] text-navy/65">Min Percentage</p>
                      <p className="text-base font-bold text-navy mt-0.5">{sch.minPercentage}%</p>
                    </div>
                    <div className="p-3 rounded-xl bg-ivory-soft border border-navy/10">
                      <p className="text-[11px] text-navy/65">Income Cap</p>
                      <p className="text-base font-bold text-navy mt-0.5">
                        ₹{(sch.maxFamilyIncomeInr / 100000).toFixed(1)}L
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-ivory-soft border border-navy/10">
                      <p className="text-[11px] text-navy/65">Seats Open</p>
                      <p className="text-base font-bold text-navy mt-0.5">{sch.seatsAvailable}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs font-semibold text-navy/70">Eligible Levels:</span>
                    {sch.eligibleLevels.map((lvl) => (
                      <span
                        key={lvl}
                        className="px-2.5 py-0.5 rounded bg-navy/5 border border-navy/15 text-xs text-navy/85"
                      >
                        {lvl}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-navy/12 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-navy/75">
                    <Calendar className="w-3.5 h-3.5 text-gold-deep" />
                    <span>
                      Deadline: <strong className="text-navy">{sch.deadline}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/scholarships/${encodeURIComponent(sch.id)}`}
                      className="btn-outline-navy px-3.5 py-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      Details
                    </Link>
                    <button
                      type="button"
                      onClick={() => openApplyModal(sch.id, true)}
                      className={`px-5 py-2.5 rounded-lg text-sm inline-flex items-center gap-2 cursor-pointer ${
                        matched ? "btn-gold" : "btn-navy"
                      }`}
                    >
                      Apply Online
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Recent Applications Status Strip */}
        <div className="mt-10 rounded-2xl bg-ivory-soft border border-navy/15 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-gold-deep" />
              <h3 className="font-editorial text-lg font-bold text-navy">
                Recent Scholarship Application Ledger
              </h3>
            </div>
            <span className="text-xs text-navy/70">
              Live updates upon online submission ({db.scholarshipApplications.length} records)
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {db.scholarshipApplications.slice(0, 6).map((app) => (
              <div
                key={app.id}
                className="p-4 rounded-xl bg-ivory border border-navy/15 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono font-bold text-gold-deep">{app.receiptCode}</p>
                    <p className="text-sm font-bold text-navy mt-0.5">{app.studentName}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full badge-gold text-[11px] font-semibold">
                    {app.status}
                  </span>
                </div>
                <p className="text-xs text-navy/75 line-clamp-1">{app.scholarshipTitle}</p>
                <div className="flex items-center justify-between text-[11px] text-navy/65 pt-1 border-t border-navy/10">
                  <span>{app.memberId}</span>
                  <span>{app.submittedAt}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Educational Resources & Learning Centre */}
      <section id="learning-centre" className="bg-navy text-ivory border-y-4 border-gold py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full badge-gold-on-navy text-xs font-semibold uppercase tracking-[0.16em]">
                <BookOpen className="w-3.5 h-3.5 text-gold" />
                <span>Permission-Verified Learning Centre</span>
              </div>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-ivory">
                Curated Study Tracks & Exam Readiness Hub
              </h2>
              <p className="text-sm sm:text-base text-ivory/75 max-w-2xl">
                Every roadmap, syllabus breakdown, and previous-year archive is reviewed by ECA Meena
                alumni mentors and sourced strictly from open-access or association-authored material.
              </p>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold mr-2">
              <Filter className="w-3.5 h-3.5" />
              Filter Track:
            </span>
            {(
              [
                "All",
                "GATE & Engineering",
                "UPSC / RPSC / RAS",
                "Programming & Interviews",
                "Previous Year Papers",
              ] as ResourceCategory[]
            ).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setResourceTab(tab)}
                className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  resourceTab === tab
                    ? "bg-gold text-navy border-gold"
                    : "bg-navy-deep text-ivory/85 border-ivory/20 hover:border-gold/60"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Resources List */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {filteredResources.map((res) => (
                <div
                  key={res.id}
                  className="rounded-2xl bg-navy-deep border border-gold/30 p-5 flex flex-col justify-between gap-4 hover:border-gold transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full badge-gold-on-navy text-[11px] font-semibold">
                        {res.category}
                      </span>
                      <span className="text-[11px] text-ivory/65">{res.format}</span>
                    </div>
                    <h3 className="font-editorial text-lg font-bold text-ivory leading-snug">
                      {res.title}
                    </h3>
                    <p className="text-xs text-ivory/75 leading-relaxed">{res.summary}</p>
                    <ul className="space-y-1.5 pt-1">
                      {res.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-xs text-ivory/85">
                          <CheckCircle2 className="w-3.5 h-3.5 text-gold shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-ivory/15 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-gold/90 font-medium">{res.verifiedSource}</span>
                    <button
                      type="button"
                      onClick={() =>
                        notify(`Opened study checklist for "${res.title}" (${res.targetAudience}).`)
                      }
                      className="text-ivory font-semibold hover:text-gold underline underline-offset-4 cursor-pointer shrink-0"
                    >
                      Save to Plan
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Interactive Practice Quiz Quick-Check Widget */}
            <div className="lg:col-span-5 rounded-2xl bg-ivory text-navy p-6 border-2 border-gold shadow-xl space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-navy/15 pb-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-gold-deep">
                    <HelpCircle className="w-4 h-4" />
                    <span>Interactive Practice Quiz</span>
                  </div>
                  <h3 className="font-editorial text-xl font-bold text-navy mt-1">
                    GATE · RAS · DSA Quick-Check
                  </h3>
                </div>
                {quizChecked && (
                  <span className="px-3 py-1 rounded-full bg-navy text-gold text-xs font-bold shrink-0">
                    Score: {quizScore} / {PRACTICE_QUIZ.length}
                  </span>
                )}
              </div>

              <div className="space-y-5">
                {PRACTICE_QUIZ.map((q, qIdx) => {
                  const chosen = quizAnswers[q.id];
                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl bg-ivory-soft border border-navy/15 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-gold-deep">
                          Q{qIdx + 1} · {q.track}
                        </span>
                        {quizChecked && chosen !== undefined && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-navy">
                            {chosen === q.correctIndex ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-gold-deep" />
                                Correct
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3.5 h-3.5 text-navy/70" />
                                Review
                              </>
                            )}
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-navy leading-snug">
                        {q.question}
                      </p>
                      <div className="grid grid-cols-1 gap-1.5">
                        {q.options.map((opt, idx) => {
                          const isSelected = chosen === idx;
                          const isCorrect = idx === q.correctIndex;
                          let optionStyle =
                            "bg-ivory border-navy/20 text-navy hover:border-navy/50";
                          if (quizChecked) {
                            if (isCorrect) {
                              optionStyle = "bg-gold/25 border-gold-deep text-navy font-bold";
                            } else if (isSelected && !isCorrect) {
                              optionStyle = "bg-navy/10 border-navy/40 text-navy/75";
                            }
                          } else if (isSelected) {
                            optionStyle = "bg-navy text-ivory border-navy font-semibold";
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={quizChecked}
                              onClick={() =>
                                setQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))
                              }
                              className={`px-3 py-2 rounded-lg border text-xs text-left transition-colors cursor-pointer disabled:cursor-default ${optionStyle}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {quizChecked && (
                        <p className="text-xs text-navy/80 bg-ivory p-2.5 rounded-lg border border-navy/10">
                          <strong className="text-navy">Explanation:</strong> {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuizChecked(true);
                    notify(
                      `Practice quiz evaluated: ${quizScore}/${PRACTICE_QUIZ.length} correct.`
                    );
                  }}
                  disabled={Object.keys(quizAnswers).length < PRACTICE_QUIZ.length}
                  className="btn-navy px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-gold" />
                  Check Instant Score
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuizAnswers({});
                    setQuizChecked(false);
                  }}
                  className="btn-outline-navy px-4 py-2.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Quiz
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Mentorship Cross-Link */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-2xl card-ivory p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-gold/45">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              <Users className="w-4 h-4" />
              <span>Need 1-on-1 Guidance or Emergency Aid?</span>
            </div>
            <h3 className="font-editorial text-2xl font-bold text-navy">
              Connect with Alumni Mentors & Student Welfare Desk
            </h3>
            <p className="text-sm text-navy/75 max-w-2xl">
              Beyond annual scholarships, verified members can request confidential examination fee,
              laptop, or hostel support through our Welfare Portal.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link href="/welfare" className="btn-navy px-5 py-3 rounded-lg text-sm">
              Open Welfare Desk
            </Link>
            <button
              type="button"
              onClick={() => openApplyModal(undefined, true)}
              className="btn-gold px-5 py-3 rounded-lg text-sm cursor-pointer"
            >
              Start Application
            </button>
          </div>
        </div>
      </section>

      {/* Online Scholarship Application Modal & Instant Printable Receipt */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-deep/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="scholarship-modal-title"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-ivory text-navy border-2 border-gold shadow-2xl overflow-hidden my-8">
            <div className="bg-navy text-ivory px-6 py-4 flex items-center justify-between border-b border-gold/40 no-print">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
                  Online Scholarship Application
                </p>
                <h2 id="scholarship-modal-title" className="font-editorial text-xl font-bold">
                  {submittedReceipt
                    ? "Official Application Receipt"
                    : "Submit Verified Scholarship Form"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-ivory/80 hover:text-gold hover:bg-ivory/10 cursor-pointer"
                aria-label="Close application modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submittedReceipt ? (
              <div className="p-6 sm:p-8 space-y-6">
                <div className="rounded-2xl bg-ivory-soft border-2 border-gold p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/15 pb-4">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-deep">
                        ECA Meena Educational & Welfare Association
                      </span>
                      <h3 className="font-editorial text-2xl font-bold text-navy mt-0.5">
                        Scholarship Acknowledgement Receipt
                      </h3>
                    </div>
                    <div className="px-3.5 py-2 rounded-lg bg-navy text-gold font-mono text-sm font-bold">
                      {submittedReceipt.receiptCode}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-navy/65">Program Applied</p>
                      <p className="font-bold text-navy">{submittedReceipt.scholarshipTitle}</p>
                    </div>
                    <div>
                      <p className="text-xs text-navy/65">Application ID</p>
                      <p className="font-mono font-bold text-navy">{submittedReceipt.id}</p>
                    </div>
                    <div>
                      <p className="text-xs text-navy/65">Applicant Name</p>
                      <p className="font-semibold text-navy">{submittedReceipt.studentName}</p>
                    </div>
                    <div>
                      <p className="text-xs text-navy/65">Member / Student ID</p>
                      <p className="font-mono font-semibold text-navy">
                        {submittedReceipt.memberId}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-navy/65">Batch & Academic Score</p>
                      <p className="font-semibold text-navy">
                        {submittedReceipt.batchOrYear} · {submittedReceipt.percentage}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-navy/65">Annual Family Income</p>
                      <p className="font-semibold text-navy">
                        {formatInr(submittedReceipt.familyIncomeInr)}
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-ivory border border-navy/15 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-gold-deep" />
                      <span>
                        Documents Queued:{" "}
                        <strong>{submittedReceipt.documentsUploaded.join(", ")}</strong>
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full badge-gold font-semibold">
                      {submittedReceipt.status} · {submittedReceipt.submittedAt}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 no-print">
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="btn-navy px-4 py-2.5 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Printer className="w-4 h-4 text-gold" />
                      Print / Save PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadReceipt(submittedReceipt)}
                      className="btn-gold px-4 py-2.5 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Download Receipt (.txt)
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="btn-outline-navy px-4 py-2.5 rounded-lg text-xs cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="p-6 space-y-4">
                {formError && (
                  <div className="p-3.5 rounded-xl bg-navy text-ivory border border-gold text-xs flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-gold shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="app-scholarship"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                  >
                    Scholarship Program
                  </label>
                  <select
                    id="app-scholarship"
                    value={selectedScholarshipId}
                    onChange={(e) => setSelectedScholarshipId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/25 text-navy text-sm font-medium focus:outline-none focus:border-gold"
                  >
                    {db.scholarships.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({formatInr(s.amountInr)} · Min {s.minPercentage}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="app-name"
                      className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                    >
                      Student Full Name
                    </label>
                    <input
                      id="app-name"
                      type="text"
                      required
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g. Rohitash Meena"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="app-member-id"
                      className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                    >
                      Member / Student ID
                    </label>
                    <input
                      id="app-member-id"
                      type="text"
                      required
                      value={memberId}
                      onChange={(e) => setMemberId(e.target.value)}
                      placeholder="e.g. SGM-2022-0449"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/25 text-navy text-sm font-mono focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="app-batch"
                      className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                    >
                      Batch / Year
                    </label>
                    <input
                      id="app-batch"
                      type="text"
                      required
                      value={batchOrYear}
                      onChange={(e) => setBatchOrYear(e.target.value)}
                      placeholder="2027 (3rd Year CSE)"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="app-percentage"
                      className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                    >
                      Percentage (%)
                    </label>
                    <input
                      id="app-percentage"
                      type="number"
                      min={0}
                      max={100}
                      step={0.1}
                      required
                      value={appPercentage}
                      onChange={(e) => setAppPercentage(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="app-income"
                      className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                    >
                      Family Income (₹)
                    </label>
                    <input
                      id="app-income"
                      type="number"
                      min={0}
                      step={1000}
                      required
                      value={appIncome}
                      onChange={(e) => setAppIncome(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="app-statement"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5"
                  >
                    Statement of Purpose & Financial Need (Min 10 characters)
                  </label>
                  <textarea
                    id="app-statement"
                    rows={3}
                    required
                    value={statement}
                    onChange={(e) => setStatement(e.target.value)}
                    placeholder="Briefly describe your academic goals, achievements, and how this scholarship will assist your education..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-ivory-soft border border-navy/15 space-y-2 text-xs text-navy/80">
                  <div className="flex items-center gap-2 font-semibold text-navy">
                    <ShieldCheck className="w-4 h-4 text-gold-deep shrink-0" />
                    <span>Attach Supporting Documents (Marksheet, Income Certificate, ID — PDF/JPG/PNG, max 5 MB each)</span>
                  </div>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      const valid = files.filter((f) => f.size <= 5 * 1024 * 1024).slice(0, 6);
                      if (valid.length < files.length) {
                        notify("Files over 5 MB were skipped.");
                      }
                      setSelectedDocNames(valid.map((f) => `${f.name} (${Math.max(1, Math.round(f.size / 1024))} KB)`));
                      if (!session || valid.length === 0) {
                        setSelectedDocUrls([]);
                        return;
                      }
                      setUploadingDocs(true);
                      const uploadedUrls: string[] = [];
                      for (const file of valid) {
                        try {
                          const fd = new FormData();
                          fd.append("file", file);
                          const upRes = await fetch("/api/upload", { method: "POST", body: fd });
                          if (upRes.ok) {
                            const upData = (await upRes.json()) as { url?: string };
                            if (upData.url) uploadedUrls.push(upData.url);
                          }
                        } catch {
                          // graceful fallback to filename log
                        }
                      }
                      setSelectedDocUrls(uploadedUrls);
                      setUploadingDocs(false);
                      if (uploadedUrls.length > 0) {
                        notify(`Uploaded ${uploadedUrls.length} document(s) securely.`);
                      }
                    }}
                    className="block w-full text-xs text-navy file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-navy/25 file:text-xs file:font-semibold file:bg-ivory file:text-navy hover:file:bg-gold/20 cursor-pointer"
                  />
                  {uploadingDocs && (
                    <p className="text-[11px] font-semibold text-navy">Uploading documents securely...</p>
                  )}
                  {selectedDocNames.length > 0 && (
                    <p className="text-[11px] font-semibold text-gold-deep">
                      Selected ({selectedDocNames.length}): {selectedDocNames.join(" · ")}
                      {selectedDocUrls.length > 0 ? ` · ${selectedDocUrls.length} stored securely` : ""}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="btn-outline-navy px-4 py-2.5 rounded-lg text-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-gold px-6 py-2.5 rounded-lg text-sm inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? "Submitting..." : "Submit & Generate Receipt"}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
