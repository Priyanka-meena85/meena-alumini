import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { Scale, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms of Use & Association Charter",
  description:
    "Membership eligibility, transparent donation rules, scholarship review governance, and acceptable use terms for GT ECA Meena Educational & Welfare Association.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <div className="bg-ivory text-navy min-h-screen">
      <section className="bg-navy text-ivory py-12 border-b-4 border-gold">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-gold">
            <Scale className="w-3.5 h-3.5" />
            Governance &amp; Compliance
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold mt-2">
            Terms of Use &amp; Association Charter
          </h1>
          <p className="text-sm text-ivory/80 mt-2">
            GT ECA Meena Educational &amp; Welfare Association · Independent Alumni &amp; Student Support Platform
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8 text-sm leading-relaxed text-navy/85">
        <div className="card-ivory-elevated rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl font-bold text-navy">1. Membership &amp; Verification</h2>
          <p>
            Registration is open to Engineering College Ajmer students, alumni, faculty, and eligible community members.
            All new registrations enter <strong>Pending</strong> verification until reviewed by the Membership
            Coordinator or authorized committee officers. Digital ID cards activate strictly upon <strong>Approved</strong>{" "}
            status.
          </p>
        </div>

        <div className="card-ivory rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl font-bold text-navy">2. Scholarships, Welfare &amp; Fair Review</h2>
          <ul className="space-y-2">
            {[
              "Applicants must submit accurate academic marksheets and family income declarations.",
              "Misrepresentation or falsified certificates result in immediate rejection and account suspension.",
              "Scholarship and emergency welfare disbursements depend on committee verification and available fund corpus.",
            ].map((rule) => (
              <li key={rule} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-gold-deep shrink-0 mt-0.5" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card-ivory rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl font-bold text-navy">3. Donations, Receipts &amp; Audits</h2>
          <p>
            Voluntary contributions are allocated exclusively to the designated fund selected at checkout (Scholarship,
            Emergency, Girls Empowerment, Education Development, or General Welfare). Donors should verify official
            receipt numbers at <Link href="/verify" className="underline decoration-gold font-semibold">/verify</Link> and
            consult the Treasurer regarding statutory tax-exemption applicability before claiming deductions.
          </p>
        </div>

        <div className="card-ivory rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl font-bold text-navy">4. Community Conduct &amp; Institutional Independence</h2>
          <p>
            Members using the Mentorship, Startup Pitch, or Referral boards agree to uphold respectful academic and
            professional conduct. This association platform independently complements Engineering College Ajmer
            (<span className="font-semibold">ecajmer.ac.in</span>) and AAECA (<span className="font-semibold">aaeca.org.in</span>).
          </p>
        </div>
      </section>
    </div>
  );
}
