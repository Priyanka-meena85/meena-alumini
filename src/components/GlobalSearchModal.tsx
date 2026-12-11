"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, X, Award, Users, Compass, Briefcase, Calendar, MapPin, ArrowRight } from "lucide-react";
import { usePlatform } from "./PlatformContext";

interface SearchResult {
  id: string;
  kind: "Scholarship" | "Member" | "Mentor" | "Opportunity" | "Event" | "Chapter";
  title: string;
  subtitle: string;
  href: string;
}

export function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { db } = usePlatform();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === "Escape" && open) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    for (const sch of db.scholarships) {
      if (!q || `${sch.title} ${sch.category} ${sch.description}`.toLowerCase().includes(q)) {
        list.push({
          id: `sch-${sch.id}`,
          kind: "Scholarship",
          title: sch.title,
          subtitle: `${sch.category} · ₹${sch.amountInr.toLocaleString("en-IN")} · Min ${sch.minPercentage}%`,
          href: `/scholarships/${encodeURIComponent(sch.id)}`,
        });
      }
    }

    for (const ev of db.events.filter((e) => e.isPublished)) {
      if (!q || `${ev.title} ${ev.venue} ${ev.category}`.toLowerCase().includes(q)) {
        list.push({
          id: `ev-${ev.id}`,
          kind: "Event",
          title: ev.title,
          subtitle: `${ev.date} · ${ev.venue} (${ev.mode})`,
          href: `/events/${encodeURIComponent(ev.id)}`,
        });
      }
    }

    for (const mnt of db.mentors) {
      if (!q || `${mnt.name} ${mnt.specialization} ${mnt.organization}`.toLowerCase().includes(q)) {
        list.push({
          id: `mnt-${mnt.id}`,
          kind: "Mentor",
          title: mnt.name,
          subtitle: `${mnt.specialization} · ${mnt.designation}`,
          href: "/community#mentorship",
        });
      }
    }

    for (const job of db.opportunities.filter((o) => o.isApproved)) {
      if (!q || `${job.title} ${job.organization} ${job.type} ${job.location}`.toLowerCase().includes(q)) {
        list.push({
          id: `job-${job.id}`,
          kind: "Opportunity",
          title: job.title,
          subtitle: `${job.organization} · ${job.type} · ${job.location}`,
          href: "/opportunities",
        });
      }
    }

    const cities = Array.from(
      new Set(
        db.members
          .filter((m) => m.status === "Approved" && m.city.trim())
          .map((m) => m.city.trim())
      )
    );
    for (const c of cities) {
      if (!q || c.toLowerCase().includes(q) || "chapter".includes(q)) {
        list.push({
          id: `ch-${c}`,
          kind: "Chapter",
          title: `${c} Alumni Chapter`,
          subtitle: "Regional alumni & student network",
          href: `/chapters/${encodeURIComponent(c)}`,
        });
      }
    }

    for (const mem of db.members.filter((m) => m.status === "Approved" && m.privacyPublicDirectory)) {
      if (
        q &&
        `${mem.fullName} ${mem.department} ${mem.batchYear} ${mem.city} ${mem.organization} ${mem.professionGroup}`
          .toLowerCase()
          .includes(q)
      ) {
        list.push({
          id: `mem-${mem.id}`,
          kind: "Member",
          title: mem.fullName,
          subtitle: `Batch ${mem.passingYear || mem.batchYear} · ${mem.department} · ${mem.city}`,
          href: "/community#directory",
        });
      }
    }

    return list.slice(0, q ? 16 : 8);
  }, [db, query]);

  if (!open) return null;

  const iconFor = (kind: SearchResult["kind"]) => {
    switch (kind) {
      case "Scholarship":
        return <Award className="w-4 h-4 text-gold-deep" />;
      case "Member":
        return <Users className="w-4 h-4 text-navy" />;
      case "Mentor":
        return <Compass className="w-4 h-4 text-gold-deep" />;
      case "Opportunity":
        return <Briefcase className="w-4 h-4 text-navy" />;
      case "Event":
        return <Calendar className="w-4 h-4 text-gold-deep" />;
      case "Chapter":
        return <MapPin className="w-4 h-4 text-navy" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-deep/75 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 pt-12 sm:pt-20 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Global platform search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85dvh] flex flex-col rounded-2xl bg-ivory border-2 border-gold shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-3.5 sm:p-4 bg-navy text-ivory flex items-center gap-3 border-b border-gold/40">
          <Search className="w-5 h-5 text-gold shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scholarships, alumni, mentors, chapters, events, or jobs..."
            className="flex-1 min-w-0 bg-transparent text-sm text-ivory placeholder:text-ivory/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-ivory/25 text-ivory hover:text-gold hover:border-gold cursor-pointer"
            aria-label="Close global search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 sm:p-4 overflow-y-auto space-y-2 flex-1 bg-ivory-soft">
          {results.length === 0 ? (
            <div className="py-8 text-center text-xs text-navy/65">
              No matching records for &ldquo;{query}&rdquo;. Try a city (Jaipur, Ajmer), scholarship, or mentor track.
            </div>
          ) : (
            results.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={onClose}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-ivory border border-navy/12 hover:border-gold transition-colors group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-ivory-soft border border-navy/10 flex items-center justify-center shrink-0 mt-0.5">
                    {iconFor(item.kind)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-gold/15 text-navy">
                        {item.kind}
                      </span>
                      <p className="text-sm font-bold text-navy truncate">{item.title}</p>
                    </div>
                    <p className="text-xs text-navy/65 truncate mt-0.5">{item.subtitle}</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-navy/40 group-hover:text-gold-deep shrink-0" />
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
