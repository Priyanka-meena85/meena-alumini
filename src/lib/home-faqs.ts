export type FaqCategory = "All" | "Directory" | "Grants & Aid" | "Trust & Audit";

export interface FaqItem {
  category: Exclude<FaqCategory, "All">;
  question: string;
  answer: string;
  actionLabel: string;
  actionHref: string;
}

export const HOME_FAQS: FaqItem[] = [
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
      "Sign up with Google (Gmail) or your email and password in the Member Portal in under two minutes. Once approved by the Membership Coordinator, you can update your profile anytime directly from your dashboard.",
    actionLabel: "Sign Up / Update Profile",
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
