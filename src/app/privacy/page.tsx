import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { Lock, ShieldCheck, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy & Data Protection",
  description:
    "How GT ECA Meena Educational & Welfare Association protects student income declarations, alumni contact details, Google OAuth credentials, and verification records.",
  path: "/privacy",
});

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-ivory text-navy min-h-screen">
      <section className="bg-navy text-ivory py-12 border-b-4 border-gold">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-gold">
            <Lock className="w-3.5 h-3.5" />
            Data Governance &amp; Member Privacy
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold mt-2">
            Privacy Policy &amp; Student Record Protection
          </h1>
          <p className="text-sm text-ivory/80 mt-2">
            Effective Date: December 2026 · Applicable to Public Website, Member &amp; Student Portal, and Admin ERP
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8 text-sm leading-relaxed text-navy/85">
        <div className="card-ivory-elevated rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl font-bold text-navy flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-gold-deep" />
            1. Information We Collect &amp; Explicit Consent
          </h2>
          <p>
            When you register as an alumnus, student, mentor, or patron—or sign in via Google (Gmail) OAuth or Email
            &amp; Password—we collect only information required to verify association eligibility, issue digital IDs, and
            administer scholarships or welfare requests:
          </p>
          <ul className="space-y-1.5 pl-1">
            {[
              "Identity & Academic Info: Full name, batch admission/passing years, department, degree, and college affiliation.",
              "Authentication Credentials: Encrypted password hashes (scrypt / Firebase Auth) and verified email or mobile numbers.",
              "Scholarship & Welfare Records (Private): Family income figures, academic percentage, and supporting certificates submitted solely for Education or Welfare Committee review.",
              "Directory Visibility Preferences: You control whether your approved profile appears in the public Alumni Directory.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-gold-deep shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card-ivory rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl font-bold text-navy">2. Google OAuth &amp; Firebase Authentication</h2>
          <p>
            When you choose <strong>Continue with Google (Gmail)</strong>, Firebase Authentication retrieves only your
            verified email address, display name, and unique Google user identifier to match or create your membership
            profile. We never access your Gmail inbox, contacts, Drive files, or sell data to third parties.
          </p>
        </div>

        <div className="card-ivory rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl font-bold text-navy">3. Masking on Public Pages &amp; QR Verification</h2>
          <p>
            Public directories display only <strong>Approved</strong> members who opted into public visibility, and never
            expose personal phone numbers, residential addresses, private emails, or family income details. Public QR
            verification pages (<code className="font-mono">/verify/[id]</code>) confirm credential authenticity only.
          </p>
        </div>

        <div className="card-ivory rounded-2xl p-6 space-y-3">
          <h2 className="font-editorial text-xl font-bold text-navy">4. Data Retention, Correction &amp; Deletion</h2>
          <p>
            Members may edit their profile anytime from the Member Portal or submit a correction/deletion request through
            the Support Desk. Permanent deletions require authorized Super Admin confirmation and are logged in the
            immutable audit trail.
          </p>
          <div className="pt-2">
            <Link href="/portal/member" className="btn-navy px-4 py-2 rounded-lg text-xs inline-block">
              Manage Your Profile &amp; Privacy Settings
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
