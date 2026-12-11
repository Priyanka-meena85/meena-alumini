import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Award, ArrowLeft, ArrowRight, CheckCircle2, Calendar, ShieldCheck } from "lucide-react";
import { readDatabase } from "@/lib/store";
import { buildBreadcrumbJsonLd, buildPageMetadata, getSiteUrl } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const db = await readDatabase();
  const sch = db.scholarships.find((s) => s.id.toLowerCase() === decodeURIComponent(id).toLowerCase());
  if (!sch) {
    return buildPageMetadata({
      title: "Scholarship Program",
      description: "GT ECA Meena Educational & Welfare Association scholarship program details.",
      path: `/scholarships/${id}`,
    });
  }
  return buildPageMetadata({
    title: sch.title,
    description: `${sch.description} Award: ₹${sch.amountInr.toLocaleString("en-IN")} · Deadline: ${sch.deadline}.`,
    path: `/scholarships/${sch.id}`,
    keywords: [sch.title, sch.category, "ECA Scholarship", "Rajasthan Student Grant"],
  });
}

export default async function ScholarshipDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = await readDatabase();
  const sch = db.scholarships.find((s) => s.id.toLowerCase() === decodeURIComponent(id).toLowerCase());
  if (!sch) notFound();

  const baseUrl = getSiteUrl();
  const grantJsonLd = {
    "@context": "https://schema.org",
    "@type": "MonetaryGrant",
    name: sch.title,
    description: sch.description,
    amount: {
      "@type": "MonetaryAmount",
      currency: "INR",
      value: sch.amountInr,
    },
    funder: {
      "@type": "Organization",
      name: "GT ECA Meena Educational & Welfare Association",
      url: baseUrl,
    },
  };

  return (
    <div className="bg-ivory text-navy min-h-screen">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Education & Scholarships", path: "/education" },
          { name: sch.title, path: `/scholarships/${sch.id}` },
        ])}
      />
      <JsonLd data={grantJsonLd} />

      <section className="bg-navy text-ivory py-12 border-b-4 border-gold">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-4">
          <Link href="/education" className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" />
            All Scholarships &amp; Eligibility Finder
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full badge-gold-on-navy text-xs font-bold uppercase tracking-wider">
              {sch.category}
            </span>
            <span className="px-3 py-1 rounded-full bg-gold text-navy text-xs font-bold uppercase">
              {sch.status}
            </span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-tight">{sch.title}</h1>
          <p className="text-sm sm:text-base text-ivory/80 max-w-3xl leading-relaxed">{sch.description}</p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card-ivory-elevated rounded-xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-navy/60">Grant Amount</p>
            <p className="font-editorial text-2xl font-bold text-navy mt-1">
              ₹{sch.amountInr.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="card-ivory-elevated rounded-xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-navy/60">Min Aggregate</p>
            <p className="font-editorial text-2xl font-bold text-navy mt-1">{sch.minPercentage}%</p>
          </div>
          <div className="card-ivory-elevated rounded-xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-navy/60">Income Cap</p>
            <p className="font-editorial text-2xl font-bold text-navy mt-1">
              ₹{(sch.maxFamilyIncomeInr / 100000).toFixed(1)}L/yr
            </p>
          </div>
          <div className="card-ivory-elevated rounded-xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-navy/60">Deadline</p>
            <p className="font-editorial text-xl font-bold text-navy mt-1 inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-gold-deep" />
              {sch.deadline}
            </p>
          </div>
        </div>

        <div className="card-ivory rounded-2xl p-6 sm:p-8 space-y-5">
          <h2 className="font-editorial text-2xl font-bold text-navy flex items-center gap-2">
            <Award className="w-5 h-5 text-gold-deep" />
            Eligibility &amp; Required Verification
          </h2>
          <div className="flex flex-wrap gap-2">
            {sch.eligibleLevels.map((lvl) => (
              <span key={lvl} className="px-3 py-1.5 rounded-lg bg-ivory-soft border border-navy/15 text-xs font-semibold text-navy inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-gold-deep" />
                {lvl}
              </span>
            ))}
          </div>
          <p className="text-sm text-navy/80 leading-relaxed flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-gold-deep shrink-0 mt-0.5" />
            <span>
              Available seats this cycle: <strong>{sch.seatsAvailable}</strong>. Applicants submit marksheets and income
              declarations privately through the Education Hub for Education Committee review.
            </span>
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/education#eligibility-finder" className="btn-gold px-6 py-3 rounded-xl text-xs sm:text-sm inline-flex items-center gap-2">
              Check Eligibility &amp; Apply Online
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/portal/member?panel=student" className="btn-outline-navy px-5 py-3 rounded-xl text-xs sm:text-sm">
              Track Application in Student Portal
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
