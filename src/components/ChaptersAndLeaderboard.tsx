"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, Trophy, Users, Sparkles, ArrowRight, CalendarClock } from "lucide-react";
import { usePlatform } from "./PlatformContext";

interface ChaptersAndLeaderboardProps {
  onSelectCity?: (cityLabel: string) => void;
}

export function ChaptersAndLeaderboard({ onSelectCity }: ChaptersAndLeaderboardProps) {
  const { db, language } = usePlatform();
  const [daysLeft, setDaysLeft] = useState<number>(0);

  useEffect(() => {
    const target = new Date("2026-11-14T10:00:00+05:30").getTime();
    const diffDays = Math.max(0, Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24)));
    setDaysLeft(diffDays);
  }, []);

  const approvedMembers = useMemo(
    () => db.members.filter((m) => m.status === "Approved"),
    [db.members]
  );

  const chapters = useMemo(() => {
    const counts = new Map<
      string,
      { city: string; state: string; members: number; mentors: number }
    >();
    for (const m of approvedMembers) {
      const city = m.city?.trim() || "Ajmer";
      const state = m.state?.trim() || "Rajasthan";
      const key = `${city.toLowerCase()}|${state.toLowerCase()}`;
      const prev = counts.get(key) || { city, state, members: 0, mentors: 0 };
      prev.members += 1;
      if (m.isMentor) prev.mentors += 1;
      counts.set(key, prev);
    }
    return Array.from(counts.values())
      .sort((a, b) => b.members - a.members)
      .slice(0, 6);
  }, [approvedMembers]);

  const batchLeaders = useMemo(() => {
    const map = new Map<string, { batch: string; count: number; mentors: number }>();
    for (const m of approvedMembers) {
      const batch = (m.passingYear || m.batchYear || "2026").trim();
      const prev = map.get(batch) || { batch, count: 0, mentors: 0 };
      prev.count += 1;
      if (m.isMentor) prev.mentors += 1;
      map.set(batch, prev);
    }
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [approvedMembers]);

  const maxBatchCount = Math.max(1, ...batchLeaders.map((b) => b.count));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* City Chapter Hubs */}
      <div className="lg:col-span-7 card-ivory rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-navy/12 pb-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-deep">
              <MapPin className="w-3.5 h-3.5" />
              {language === "hi" ? "शहर एवं क्षेत्रीय अध्याय" : "Active City Chapters"}
            </span>
            <h3 className="font-editorial text-xl font-bold text-navy mt-0.5">
              {language === "hi"
                ? "भारत भर में ईसीए मीणा पूर्व छात्र केंद्र"
                : "Alumni & Student Chapter Hubs"}
            </h3>
          </div>
          <span className="px-2.5 py-1 rounded-full badge-gold text-[11px] font-bold">
            {chapters.length} Active Hubs
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {chapters.map((ch) => (
            <div
              key={`${ch.city}-${ch.state}`}
              className="rounded-xl p-4 bg-ivory-soft border border-navy/12 hover:border-gold transition-colors flex flex-col justify-between gap-2"
            >
              <button
                type="button"
                onClick={() => onSelectCity?.(`${ch.city}, ${ch.state}`)}
                className={`text-left ${onSelectCity ? "cursor-pointer" : "cursor-default"}`}
              >
                <p className="font-editorial font-bold text-base text-navy">{ch.city}</p>
                <p className="text-[11px] text-navy/60">{ch.state}</p>
              </button>
              <div className="pt-2 border-t border-navy/10 flex items-center justify-between text-xs">
                <span className="font-bold text-navy inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-gold-deep" />
                  {ch.members} · {ch.mentors} Mentors
                </span>
                <Link
                  href={`/chapters/${encodeURIComponent(ch.city)}`}
                  className="text-[11px] font-bold text-navy hover:text-gold-deep inline-flex items-center gap-0.5"
                >
                  Open <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Batch-Wise Leaderboard */}
      <div className="lg:col-span-5 card-ivory-elevated rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-navy/12 pb-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gold-deep">
              <Trophy className="w-3.5 h-3.5" />
              {language === "hi" ? "बैच सहभागिता सूची" : "Batch Engagement Leaderboard"}
            </span>
            <h3 className="font-editorial text-xl font-bold text-navy mt-0.5">
              {language === "hi" ? "शीर्ष सक्रिय पूर्व छात्र बैच" : "Top Participating Batches"}
            </h3>
          </div>
          <Sparkles className="w-4 h-4 text-gold-deep" />
        </div>

        <div className="space-y-3">
          {batchLeaders.map((b, idx) => {
            const pct = Math.max(12, Math.round((b.count / maxBatchCount) * 100));
            return (
              <div key={b.batch} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-navy">
                    #{idx + 1} Batch {b.batch}
                  </span>
                  <span className="text-navy/75 font-semibold">
                    {b.count} Verified · {b.mentors} Mentors
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-navy/10 overflow-hidden">
                  <div
                    className="h-full bg-gold rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Batch Reunion & SANGAM-2026 Homecoming Countdown Banner */}
      <div className="lg:col-span-2 rounded-2xl bg-navy text-ivory p-5 sm:p-6 border-2 border-gold shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
            <CalendarClock className="w-3.5 h-3.5" />
            {language === "hi" ? "वार्षिक पूर्व छात्र महासम्मेलन उल्टी गिनती" : "Batch Reunion & Silver Jubilee Countdown"}
          </span>
          <h3 className="font-editorial text-xl sm:text-2xl font-bold text-ivory">
            {language === "hi"
              ? "संगम—2026: जीटी ईसीए वार्षिक पुनर्मिलन व छात्रवृत्ति समारोह"
              : "SANGAM—2026 Homecoming & Batch Reunion Conclave"}
          </h3>
          <p className="text-xs text-ivory/80">
            GT ECA Campus, Badliya Chouraha, Ajmer · Batches 1998–2026 Invited · QR Event Passes Open
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="rounded-xl bg-navy-deep border border-gold/50 px-4 py-2.5 text-center">
            <p className="font-editorial text-2xl font-bold text-gold">
              {daysLeft > 0 ? `${daysLeft}d` : "Nov 14"}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-ivory/75">
              {daysLeft > 0 ? (language === "hi" ? "दिन शेष" : "To Conclave") : "Ajmer Campus"}
            </p>
          </div>
          <Link
            href="/opportunities#events"
            className="btn-gold px-4 py-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {language === "hi" ? "ई-पास प्राप्त करें" : "Claim Reunion QR Pass"}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
