"use client";

import React, { useMemo } from "react";
import { MapPin, Trophy, Users, Sparkles } from "lucide-react";
import { usePlatform } from "./PlatformContext";

interface ChaptersAndLeaderboardProps {
  onSelectCity?: (cityLabel: string) => void;
}

export function ChaptersAndLeaderboard({ onSelectCity }: ChaptersAndLeaderboardProps) {
  const { db, language } = usePlatform();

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
            <button
              key={`${ch.city}-${ch.state}`}
              type="button"
              onClick={() => onSelectCity?.(`${ch.city}, ${ch.state}`)}
              className={`text-left rounded-xl p-4 bg-ivory-soft border border-navy/12 hover:border-gold transition-colors ${
                onSelectCity ? "cursor-pointer" : "cursor-default"
              }`}
            >
              <p className="font-editorial font-bold text-base text-navy">{ch.city}</p>
              <p className="text-[11px] text-navy/60">{ch.state}</p>
              <div className="mt-3 pt-2 border-t border-navy/10 flex items-center justify-between text-xs">
                <span className="font-bold text-navy inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-gold-deep" />
                  {ch.members}
                </span>
                <span className="text-[11px] text-gold-deep font-semibold">
                  {ch.mentors} Mentors
                </span>
              </div>
            </button>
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
    </div>
  );
}
