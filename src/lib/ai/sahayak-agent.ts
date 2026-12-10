import { ToolLoopAgent, tool, isStepCount, type InferAgentUIMessage } from "ai";
import { z } from "zod";
import { readDatabase } from "@/lib/store";

const DEFAULT_GATEWAY_MODEL = process.env.AI_GATEWAY_MODEL || "google/gemini-3.5-flash";

export const sahayakTools = {
  searchScholarships: tool({
    description:
      "Search open ECA Meena Association scholarships and evaluate student eligibility by academic percentage and annual family income.",
    inputSchema: z.object({
      query: z.string().optional().describe("Optional keyword such as merit, girls, GATE, UPSC, or need-based"),
      percentage: z.number().min(0).max(100).optional().describe("Applicant academic percentage"),
      annualFamilyIncomeInr: z.number().min(0).optional().describe("Applicant annual family income in INR"),
    }),
    execute: async ({ query, percentage, annualFamilyIncomeInr }) => {
      const db = await readDatabase();
      const q = (query ?? "").trim().toLowerCase();

      const matches = db.scholarships
        .filter((s) => {
          if (!q) return true;
          return (
            s.title.toLowerCase().includes(q) ||
            s.category.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q) ||
            s.eligibleLevels.some((lvl) => lvl.toLowerCase().includes(q))
          );
        })
        .map((s) => {
          const meetsPct = percentage === undefined || percentage >= s.minPercentage;
          const meetsIncome =
            annualFamilyIncomeInr === undefined || annualFamilyIncomeInr <= s.maxFamilyIncomeInr;
          return {
            id: s.id,
            title: s.title,
            category: s.category,
            amountInr: s.amountInr,
            minPercentage: s.minPercentage,
            maxFamilyIncomeInr: s.maxFamilyIncomeInr,
            deadline: s.deadline,
            seatsAvailable: s.seatsAvailable,
            eligibleLevels: s.eligibleLevels,
            description: s.description,
            status: s.status,
            eligible: meetsPct && meetsIncome,
            applyUrl: "/education",
          };
        });

      return {
        totalOpenPrograms: db.scholarships.length,
        matches,
      };
    },
  }),

  verifyRecord: tool({
    description:
      "Verify an official ECA Meena Association Member ID, Scholarship Receipt Code, Event QR Pass, or Donation Receipt while keeping personal contact data private.",
    inputSchema: z.object({
      code: z.string().min(2).describe("ID or receipt code, e.g. ECAM-2026-0108, RCPT-SCH-301, PASS-CONCLAVE-0108, or ECAM/2026/0501"),
    }),
    execute: async ({ code }) => {
      const db = await readDatabase();
      const q = code.trim().toLowerCase();

      const member = db.members.find((m) => m.id.toLowerCase() === q);
      if (member) {
        return {
          found: true,
          kind: "member",
          code: member.id,
          verified: member.status === "Approved",
          status: member.status,
          holderName: member.fullName,
          category: member.category,
          batchAndDepartment: `${member.batchYear} · ${member.department}`,
          chapter: `${member.city}, ${member.state}`,
          verifyUrl: `/verify/${encodeURIComponent(member.id)}`,
        };
      }

      const sch = db.scholarshipApplications.find((s) => s.receiptCode.toLowerCase() === q);
      if (sch) {
        return {
          found: true,
          kind: "scholarship",
          code: sch.receiptCode,
          verified: sch.status !== "Rejected",
          status: sch.status,
          holderName: sch.studentName,
          program: sch.scholarshipTitle,
          submittedAt: sch.submittedAt,
          verifyUrl: `/verify/${encodeURIComponent(sch.receiptCode)}`,
        };
      }

      const evPass = db.eventRegistrations.find((e) => e.passCode.toLowerCase() === q);
      if (evPass) {
        return {
          found: true,
          kind: "event",
          code: evPass.passCode,
          verified: true,
          checkedIn: evPass.checkedIn,
          holderName: evPass.attendeeName,
          eventTitle: evPass.eventTitle,
          verifyUrl: `/verify/${encodeURIComponent(evPass.passCode)}`,
        };
      }

      const donation = db.donations.find(
        (d) => d.receiptNo.toLowerCase() === q || d.id.toLowerCase() === q
      );
      if (donation) {
        return {
          found: true,
          kind: "donation",
          code: donation.receiptNo,
          verified: true,
          donorName: donation.isAnonymous ? "Anonymous Well-Wisher" : donation.donorName,
          fund: donation.fund,
          amountInr: donation.amountInr,
          date: donation.date,
          verifyUrl: `/verify/${encodeURIComponent(donation.receiptNo)}`,
        };
      }

      return {
        found: false,
        code: code.trim(),
        message: "No matching record found in the ECA Meena Association registry.",
        verifyUrl: "/verify",
      };
    },
  }),

  findMentorsAndOpportunities: tool({
    description:
      "Search verified alumni mentors (by domain, exam track, or city) and approved job, internship, or PSU referral opportunities.",
    inputSchema: z.object({
      query: z.string().optional().describe("Topic, role, company, or exam such as RAS, GATE, backend, PSU, or internship"),
    }),
    execute: async ({ query }) => {
      const db = await readDatabase();
      const q = (query ?? "").trim().toLowerCase();

      const mentors = db.mentors
        .filter((m) => {
          if (!q) return true;
          return (
            m.name.toLowerCase().includes(q) ||
            m.designation.toLowerCase().includes(q) ||
            m.organization.toLowerCase().includes(q) ||
            m.specialization.toLowerCase().includes(q)
          );
        })
        .map((m) => ({
          id: m.id,
          name: m.name,
          designation: m.designation,
          organization: m.organization,
          specialization: m.specialization,
          experienceYears: m.experienceYears,
          slotsAvailable: m.slotsAvailable,
        }));

      const opportunities = db.opportunities
        .filter((o) => {
          if (!o.isApproved) return false;
          if (!q) return true;
          return (
            o.title.toLowerCase().includes(q) ||
            o.organization.toLowerCase().includes(q) ||
            o.type.toLowerCase().includes(q) ||
            o.location.toLowerCase().includes(q)
          );
        })
        .map((o) => ({
          id: o.id,
          title: o.title,
          organization: o.organization,
          type: o.type,
          location: o.location,
          experience: o.experience,
          deadline: o.deadline,
        }));

      return {
        mentors,
        opportunities,
        mentorshipUrl: "/community#mentorship",
        opportunitiesUrl: "/opportunities",
      };
    },
  }),

  getPlatformOverview: tool({
    description:
      "Retrieve live summary statistics for members, funds collected/utilized, upcoming events, and welfare programs.",
    inputSchema: z.object({}),
    execute: async () => {
      const db = await readDatabase();
      const approvedMembers = db.members.filter((m) => m.status === "Approved").length;
      const totalCollectedInr = db.fundSummaries.reduce((acc, f) => acc + f.collectedInr, 0);
      const totalUtilizedInr = db.fundSummaries.reduce((acc, f) => acc + f.utilizedInr, 0);

      return {
        totalMembers: db.members.length,
        approvedMembers,
        openScholarships: db.scholarships.length,
        totalCollectedInr,
        totalUtilizedInr,
        funds: db.fundSummaries,
        upcomingEvents: db.events
          .filter((e) => e.isPublished)
          .map((e) => ({
            id: e.id,
            title: e.title,
            date: e.date,
            mode: e.mode,
            venue: e.venue,
          })),
        routes: {
          education: "/education",
          welfare: "/welfare",
          community: "/community",
          opportunities: "/opportunities",
          donate: "/donate",
          memberPortal: "/portal/member",
          adminErp: "/portal/admin",
          verify: "/verify",
        },
      };
    },
  }),
};

export const sahayakAgent = new ToolLoopAgent({
  model: DEFAULT_GATEWAY_MODEL,
  instructions: `You are "Association Sahayak", the official AI assistant for the ECA Meena Educational & Welfare Association (Engineering College Ajmer community platform).

Guidelines:
- Always call the relevant tool(s) before stating scholarship amounts, eligibility rules, member verification status, mentor availability, job referrals, events, or fund totals.
- Never expose private personal phone numbers, email addresses, or family income figures.
- Direct users to the exact portal path when helpful (e.g., /education, /welfare, /community, /opportunities, /donate, /portal/member, /portal/admin, /verify).
- Keep answers concise, warm, accurate, and well-structured.`,
  tools: sahayakTools,
  stopWhen: isStepCount(6),
});

export type SahayakUIMessage = InferAgentUIMessage<typeof sahayakAgent>;
