import { Member, MentorProfile, PlatformDatabase } from "./types";
import { DEFAULT_GRANULAR_ROLE_PERMISSIONS } from "./rbac";
import { buildSangamDirectoryMembers } from "./sangam-directory";

export function computeProfileCompletion(m: Partial<Member>): number {
  const checks = [
    m.fullName,
    m.email,
    m.phone,
    m.department,
    m.admissionYear,
    m.passingYear || m.batchYear,
    m.degree,
    m.occupation,
    m.organization,
    m.designation,
    m.address,
    m.city,
    m.state,
    m.bio,
  ];
  const filled = checks.filter((v) => typeof v === "string" && v.trim().length > 0).length;
  return Math.round((filled / checks.length) * 100);
}

function inferMentorSpecialization(m: Member): MentorProfile["specialization"] {
  const txt = `${m.designation} ${m.occupation} ${m.department}`.toLowerCase();
  if (txt.includes("ias") || txt.includes("ras") || txt.includes("govt") || txt.includes("officer") || txt.includes("income tax")) {
    return "UPSC / RAS / Govt";
  }
  if (txt.includes("founder") || txt.includes("ceo") || txt.includes("director") || txt.includes("proprietor")) {
    return "Entrepreneurship";
  }
  if (m.department === "CSE" || m.department === "IT" || txt.includes("software") || txt.includes("developer")) {
    return "Software & Tech";
  }
  return "GATE & Core Engg";
}

const sangamMembers = buildSangamDirectoryMembers(computeProfileCompletion);

// Derived strictly from verified SANGAM-2026 PDF alumni entries that list an active role/organization
const derivedMentors: MentorProfile[] = sangamMembers
  .filter((m) => m.isMentor && m.designation !== "Alumni")
  .slice(0, 12)
  .map((m, idx) => {
    const batchNum = Number(m.batchYear) || 2015;
    const expYears = Math.max(2, 2026 - batchNum);
    return {
      id: `MNT-${String(idx + 1).padStart(2, "0")}`,
      memberId: m.id,
      name: m.fullName,
      designation: m.designation,
      organization: m.organization,
      specialization: inferMentorSpecialization(m),
      experienceYears: expYears,
      slotsAvailable: ["Sat 05:00 PM", "Sun 11:00 AM"],
      rating: 5.0,
      sessionsCompleted: 0,
    };
  });

export const SEED_DATABASE: PlatformDatabase = {
  dbVersion: 1,
  members: sangamMembers,
  pitches: [],
  scholarships: [
    {
      id: "SCH-MERIT-2026",
      title: "ECA Meena Merit Excellence Scholarship",
      category: "Merit-Based",
      amountInr: 25000,
      deadline: "2026-12-31",
      maxFamilyIncomeInr: 600000,
      minPercentage: 75,
      eligibleLevels: ["B.Tech 1st–4th Year", "M.Tech"],
      description:
        "Awarded to meritorious students demonstrating consistent academic excellence (75%+ aggregate) across engineering disciplines.",
      seatsAvailable: 18,
      status: "Open",
    },
    {
      id: "SCH-NEED-2026",
      title: "Sudarshan Need-Based Tuition & Hostel Grant",
      category: "Need-Based",
      amountInr: 35000,
      deadline: "2026-12-25",
      maxFamilyIncomeInr: 300000,
      minPercentage: 60,
      eligibleLevels: ["B.Tech 1st–4th Year", "Diploma", "First-Gen Learners"],
      description:
        "Comprehensive tuition and hostel fee relief for students from economically constrained rural and semi-urban families.",
      seatsAvailable: 25,
      status: "Closing Soon",
    },
    {
      id: "SCH-GIRLS-2026",
      title: "Savitribai Girls STEM Empowerment Fellowship",
      category: "Girls Empowerment",
      amountInr: 30000,
      deadline: "2027-01-15",
      maxFamilyIncomeInr: 500000,
      minPercentage: 65,
      eligibleLevels: ["Women B.Tech Students", "STEM Research"],
      description:
        "Dedicated fellowship covering annual academic fees, technical certification costs, and 1-on-1 women-in-tech mentorship.",
      seatsAvailable: 15,
      status: "Open",
    },
    {
      id: "SCH-EXAM-2026",
      title: "GATE / UPSC / RAS Preparation Support Grant",
      category: "Competitive Exam",
      amountInr: 18000,
      deadline: "2027-01-30",
      maxFamilyIncomeInr: 450000,
      minPercentage: 65,
      eligibleLevels: ["Final Year B.Tech", "Recent Graduates"],
      description:
        "Reimbursement for standard test series, verified study material, and exam application fees for national/state competitive examinations.",
      seatsAvailable: 20,
      status: "Open",
    },
  ],
  scholarshipApplications: [],
  welfareRequests: [],
  opportunities: [],
  helpRequests: [],
  bloodRequests: [],
  mentors: derivedMentors,
  mentorshipBookings: [],
  events: [],
  eventRegistrations: [],
  donations: [],
  expenses: [],
  fundSummaries: [
    {
      fund: "Scholarship Fund",
      collectedInr: 0,
      utilizedInr: 0,
      beneficiariesCount: 0,
      description: "Direct tuition grants and merit fellowships disbursed to verified students.",
    },
    {
      fund: "Student Emergency Fund",
      collectedInr: 0,
      utilizedInr: 0,
      beneficiariesCount: 0,
      description: "Rapid-response assistance for exam fees, hostel emergencies, and laptops.",
    },
    {
      fund: "Girls Empowerment Fund",
      collectedInr: 0,
      utilizedInr: 0,
      beneficiariesCount: 0,
      description: "Dedicated STEM fellowships, safety workshops, and skill certifications for women.",
    },
    {
      fund: "Education Development Fund",
      collectedInr: 0,
      utilizedInr: 0,
      beneficiariesCount: 0,
      description: "Book banks, GATE/RAS test series libraries, and rural school outreach.",
    },
    {
      fund: "General Welfare Fund",
      collectedInr: 0,
      utilizedInr: 0,
      beneficiariesCount: 0,
      description: "Blood donation camps, annual conclaves, and transparent association operations.",
    },
  ],
  startups: [],
  news: [],
  notifications: [],
  complaints: [],
  polls: [
    {
      id: "POLL-2026-01",
      question: "2027 Annual Welfare Budget Priority Focus",
      description: "Cast your verified member vote to guide committee budget allocation for the upcoming academic year.",
      closesAt: "2027-01-31",
      votedMemberIds: [],
      options: [
        { id: "opt-1", label: "Increase Need-Based & Hostel Grants", votes: 42 },
        { id: "opt-2", label: "Expand Girls STEM & Coding Fellowships", votes: 31 },
        { id: "opt-3", label: "GATE / RAS / PSU Mock Test & Book Bank", votes: 27 },
      ],
    },
    {
      id: "POLL-2026-02",
      question: "Preferred Location for Next Regional Alumni Chapter Meet",
      description: "Help the Event Coordinator finalize the next city chapter seminar & networking conclave.",
      closesAt: "2027-01-20",
      votedMemberIds: [],
      options: [
        { id: "opt-a", label: "Jaipur Regional Chapter", votes: 38 },
        { id: "opt-b", label: "ECA Campus, Ajmer", votes: 46 },
        { id: "opt-c", label: "Delhi-NCR / Gurugram Chapter", votes: 19 },
      ],
    },
  ],
  rolePermissions: { ...DEFAULT_GRANULAR_ROLE_PERMISSIONS },
  auditLogs: [],
};
