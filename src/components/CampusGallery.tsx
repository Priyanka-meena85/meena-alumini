"use client";

import React, { useState } from "react";
import { Award, Calendar, HeartHandshake, Users, X, Maximize2 } from "lucide-react";
import { EcaLogo } from "./EcaLogo";

interface GalleryItem {
  id: string;
  tag: string;
  title: string;
  location: string;
  date: string;
  summary: string;
  icon: "award" | "users" | "heart" | "calendar";
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: "gal-conclave",
    tag: "Annual Meet",
    title: "SANGAM Alumni & Student Welfare Conclave",
    location: "ECA Campus Auditorium, Ajmer",
    date: "Annual Flagship",
    summary:
      "Senior alumni from Batches 1998–2025 mentoring final-year students on PSU careers, software architecture, and state services.",
    icon: "users",
  },
  {
    id: "gal-scholarship",
    tag: "Scholarships",
    title: "Merit & Need-Based Fellowship Felicitation",
    location: "Engineering College Ajmer",
    date: "Academic Cycle 2026–27",
    summary:
      "Direct tuition and hostel support cheques awarded transparently following Education Committee verification.",
    icon: "award",
  },
  {
    id: "gal-blood",
    tag: "Social Welfare",
    title: "Voluntary Blood Donation & Health Camp",
    location: "Student Activity Centre, Ajmer",
    date: "Community Drive",
    summary:
      "Student volunteers and alumni donors partnering with local hospital blood banks for emergency community care.",
    icon: "heart",
  },
  {
    id: "gal-workshop",
    tag: "Career Track",
    title: "GATE, UPSC & RAS Strategy Intensive",
    location: "Hybrid Chapter Seminar",
    date: "Monthly Series",
    summary:
      "Interactive mock interviews, study-material distribution, and 1-on-1 mentoring led by alumni officers and engineers.",
    icon: "calendar",
  },
];

export function CampusGallery() {
  const [activeItem, setActiveItem] = useState<GalleryItem | null>(null);

  const renderIcon = (kind: GalleryItem["icon"]) => {
    switch (kind) {
      case "award":
        return <Award className="w-7 h-7 text-gold" />;
      case "users":
        return <Users className="w-7 h-7 text-gold" />;
      case "heart":
        return <HeartHandshake className="w-7 h-7 text-gold" />;
      case "calendar":
        return <Calendar className="w-7 h-7 text-gold" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
            Activity &amp; Milestone Showcase
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
            Campus Programs &amp; Welfare Gallery
          </h2>
        </div>
        <p className="text-xs text-navy/65">
          Tap any milestone card to view program highlights.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {GALLERY_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveItem(item)}
            className="text-left card-ivory rounded-2xl overflow-hidden hover:border-gold transition-all group cursor-pointer flex flex-col justify-between"
          >
            <div className="bg-navy text-ivory p-5 border-b-2 border-gold flex items-center justify-between">
              <div className="flex items-center gap-3">
                <EcaLogo size={34} />
                {renderIcon(item.icon)}
              </div>
              <Maximize2 className="w-4 h-4 text-gold/75 group-hover:text-gold transition-colors" />
            </div>
            <div className="p-5 space-y-2 flex-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded-full badge-gold font-bold">{item.tag}</span>
                <span className="text-navy/60 font-medium">{item.date}</span>
              </div>
              <h3 className="font-editorial text-base font-bold text-navy leading-snug">
                {item.title}
              </h3>
              <p className="text-xs text-navy/70 line-clamp-2">{item.summary}</p>
            </div>
          </button>
        ))}
      </div>

      {activeItem && (
        <div
          className="fixed inset-0 z-50 bg-navy-deep/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveItem(null)}
        >
          <div
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-ivory text-navy border-2 border-gold shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-navy text-ivory p-5 flex items-start justify-between gap-4 border-b-4 border-gold">
              <div className="flex items-center gap-3">
                <EcaLogo size={42} />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gold">
                    {activeItem.tag} · {activeItem.date}
                  </span>
                  <h3 className="font-editorial text-xl font-bold mt-0.5">{activeItem.title}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                className="p-1.5 rounded-lg border border-ivory/25 text-ivory hover:text-gold cursor-pointer"
                aria-label="Close gallery preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-gold-deep">
                Venue: {activeItem.location}
              </p>
              <p className="text-navy/85 leading-relaxed">{activeItem.summary}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
