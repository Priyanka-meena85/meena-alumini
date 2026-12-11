import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Calendar, MapPin, Users, QrCode } from "lucide-react";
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
  const ev = db.events.find((e) => e.id.toLowerCase() === decodeURIComponent(id).toLowerCase() && e.isPublished);
  if (!ev) {
    return buildPageMetadata({
      title: "Association Event",
      description: "GT ECA Meena Educational & Welfare Association community event and QR pass registration.",
      path: `/events/${id}`,
    });
  }
  return buildPageMetadata({
    title: ev.title,
    description: `${ev.date} · ${ev.venue} (${ev.mode}). ${ev.description}`,
    path: `/events/${ev.id}`,
    keywords: [ev.title, ev.category, "ECA Alumni Meet", ev.venue],
  });
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = await readDatabase();
  const ev = db.events.find((e) => e.id.toLowerCase() === decodeURIComponent(id).toLowerCase() && e.isPublished);
  if (!ev) notFound();

  const baseUrl = getSiteUrl();
  const eventJsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: ev.title,
    startDate: ev.date,
    eventAttendanceMode:
      ev.mode === "Online"
        ? "https://schema.org/OnlineEventAttendanceMode"
        : ev.mode === "Hybrid"
        ? "https://schema.org/MixedEventAttendanceMode"
        : "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: ev.venue },
    description: ev.description,
    organizer: {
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
          { name: "Careers & Events", path: "/opportunities" },
          { name: ev.title, path: `/events/${ev.id}` },
        ])}
      />
      <JsonLd data={eventJsonLd} />

      <section className="bg-navy text-ivory py-12 border-b-4 border-gold">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-4">
          <Link href="/opportunities" className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" />
            All Events &amp; Programs
          </Link>
          <span className="inline-block px-3 py-1 rounded-full badge-gold-on-navy text-xs font-bold uppercase tracking-wider">
            {ev.category} · {ev.mode}
          </span>
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-tight">{ev.title}</h1>
          <p className="text-sm sm:text-base text-ivory/80 max-w-3xl leading-relaxed">{ev.description}</p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card-ivory-elevated rounded-xl p-5 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-navy/60 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-gold-deep" /> Date &amp; Time
            </p>
            <p className="font-bold text-navy">{ev.date}</p>
            <p className="text-xs text-navy/70">{ev.time}</p>
          </div>
          <div className="card-ivory-elevated rounded-xl p-5 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-navy/60 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-gold-deep" /> Venue / Mode
            </p>
            <p className="font-bold text-navy">{ev.venue}</p>
            <p className="text-xs text-navy/70">{ev.mode}</p>
          </div>
          <div className="card-ivory-elevated rounded-xl p-5 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-navy/60 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-gold-deep" /> Registrations
            </p>
            <p className="font-bold text-navy">
              {ev.registrationsCount} / {ev.capacity}
            </p>
            <p className="text-xs text-navy/70">Digital QR Pass Enabled</p>
          </div>
        </div>

        <div className="card-ivory rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-editorial text-xl font-bold text-navy flex items-center gap-2">
              <QrCode className="w-5 h-5 text-gold-deep" />
              Instant Digital Event Pass &amp; Check-In
            </h2>
            <p className="text-xs sm:text-sm text-navy/75">
              Register online to generate your verifiable QR entry pass and receive event reminders.
            </p>
          </div>
          <Link href="/opportunities#events" className="btn-gold px-6 py-3 rounded-xl text-xs sm:text-sm inline-flex items-center gap-2 shrink-0">
            Register &amp; Get QR Pass
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
