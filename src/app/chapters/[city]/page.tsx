import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, MapPin, ShieldCheck, Users, GraduationCap, Compass } from "lucide-react";
import { readDatabase } from "@/lib/store";
import { sanitizeDatabaseForViewer } from "@/lib/sanitize";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city } = await params;
  const decodedCity = decodeURIComponent(city);
  return buildPageMetadata({
    title: `${decodedCity} Alumni & Student Chapter`,
    description: `Connect with verified GT ECA Meena Educational & Welfare Association alumni, mentors, engineers, officers, and entrepreneurs in ${decodedCity}.`,
    path: `/chapters/${encodeURIComponent(decodedCity)}`,
    keywords: [`${decodedCity} Alumni Chapter`, "ECA Meena Chapter", `${decodedCity} Mentors`],
  });
}

export default async function CityChapterPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city } = await params;
  const decodedCity = decodeURIComponent(city).trim();
  const rawDb = await readDatabase();
  const publicDb = sanitizeDatabaseForViewer(rawDb, null);

  const chapterMembers = publicDb.members.filter(
    (m) => m.status === "Approved" && m.city.toLowerCase() === decodedCity.toLowerCase()
  );
  const mentorsCount = chapterMembers.filter((m) => m.isMentor).length;

  return (
    <div className="bg-ivory text-navy min-h-screen">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Community & Chapters", path: "/community" },
          { name: `${decodedCity} Chapter`, path: `/chapters/${encodeURIComponent(decodedCity)}` },
        ])}
      />

      <section className="bg-navy text-ivory py-12 border-b-4 border-gold">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
          <Link href="/community" className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" />
            All Chapters &amp; Directory
          </Link>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full badge-gold-on-navy text-xs font-bold uppercase tracking-wider">
            <MapPin className="w-3.5 h-3.5" />
            Regional Alumni Chapter
          </span>
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-tight">
            {decodedCity} Chapter — SANGAM Network
          </h1>
          <p className="text-sm sm:text-base text-ivory/80 max-w-2xl">
            Verified alumni, working professionals, mentors, and students connected with GT ECA Meena Association in{" "}
            {decodedCity}.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="card-ivory-elevated rounded-xl p-4">
            <p className="text-[11px] font-bold uppercase text-navy/60">Public Verified Members</p>
            <p className="font-editorial text-2xl font-bold text-navy mt-1 flex items-center gap-2">
              <Users className="w-5 h-5 text-gold-deep" />
              {chapterMembers.length}
            </p>
          </div>
          <div className="card-ivory-elevated rounded-xl p-4">
            <p className="text-[11px] font-bold uppercase text-navy/60">Chapter Mentors</p>
            <p className="font-editorial text-2xl font-bold text-navy mt-1 flex items-center gap-2">
              <Compass className="w-5 h-5 text-gold-deep" />
              {mentorsCount}
            </p>
          </div>
          <div className="card-ivory-elevated rounded-xl p-4 col-span-2 sm:col-span-1">
            <p className="text-[11px] font-bold uppercase text-navy/60">Join Chapter</p>
            <Link href="/portal/member?tab=register" className="btn-gold px-4 py-2 rounded-lg text-xs inline-block mt-1.5">
              Register / Link Your City
            </Link>
          </div>
        </div>

        {chapterMembers.length === 0 ? (
          <div className="card-ivory rounded-2xl p-8 text-center space-y-3">
            <p className="font-editorial text-xl font-bold text-navy">
              No Public Profiles Listed Yet in {decodedCity}
            </p>
            <p className="text-xs sm:text-sm text-navy/70">
              Members who select &ldquo;Show in Public Directory&rdquo; inside the Member Portal appear here once approved.
            </p>
            <Link href="/community" className="btn-navy px-5 py-2.5 rounded-lg text-xs inline-block">
              Browse Full SANGAM Directory
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {chapterMembers.map((m) => (
              <article key={m.id} className="card-ivory rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full badge-gold text-[10px] font-bold">
                    {m.professionGroup}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-navy text-ivory text-[10px] font-semibold">
                    <ShieldCheck className="w-3 h-3 text-gold" />
                    Verified
                  </span>
                </div>
                <div>
                  <h2 className="font-editorial text-lg font-bold text-navy">{m.fullName}</h2>
                  <p className="text-xs text-navy/75">
                    {m.designation} · {m.organization}
                  </p>
                </div>
                <p className="text-xs text-navy/70 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-gold-deep" />
                  Batch {m.passingYear || m.batchYear} · {m.department}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
