"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck, BookOpen, Scale, Users, ArrowRight, CheckCircle2 } from "lucide-react";
import { ALL_ADMIN_ROLES, ROLE_PERMISSIONS } from "@/lib/rbac";
import { AdminRole } from "@/lib/types";
import { Tilt3DCard } from "@/components/Tilt3DCard";
import { CampusGallery } from "@/components/CampusGallery";

export default function AboutPage() {
  const [selectedRole, setSelectedRole] = useState<AdminRole>(ALL_ADMIN_ROLES[0]);

  const committee = [
    { name: "President Desk", role: "President", batch: "Executive Wing", city: "Jaipur", focus: "Institutional Vision & Policy" },
    { name: "General Secretary Desk", role: "General Secretary", batch: "Operations Wing", city: "Ajmer", focus: "PSU Guidance & Welfare Coordination" },
    { name: "Alumni Guidance Desk", role: "Vice President", batch: "Civil Services", city: "Rajasthan", focus: "UPSC / RAS Mentorship & Rural Outreach" },
    { name: "Education Committee", role: "Education Chair", batch: "Academic Wing", city: "Ajmer", focus: "Scholarships, Eligibility & STEM Grants" },
    { name: "Startup & MSME Cell", role: "Incubation Lead", batch: "SANGAM—2026", city: "Rajasthan", focus: "Final-Year Startup Selection & Pitch Feed" },
    { name: "Finance & Audit Desk", role: "Treasurer & Auditor", batch: "Governance", city: "Ajmer", focus: "Transparent Fund Utilization & Audits" },
  ];

  return (
    <div className="bg-ivory text-navy">
      {/* 3D Depth Header */}
      <section className="bg-navy hero-3d-grid text-ivory py-12 border-b-4 border-gold">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <span className="inline-block px-3 py-1 rounded-full badge-gold-on-navy text-[11px] font-bold uppercase tracking-[0.16em]">
            About the Association
          </span>
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold mt-3">
            Governance, Vision &amp; SANGAM—2026
          </h1>
          <p className="text-sm sm:text-base text-ivory/80 max-w-2xl mt-3">
            Connecting GT ECA Meena Educational &amp; Welfare Association batches (1998–2025) through scholarships,
            mentorship, welfare aid, and open fund governance.
          </p>
        </div>
      </section>

      {/* Vision, Mission, Objectives (3D Interactive Cards) */}
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <Tilt3DCard maxTilt={6} className="card-ivory-elevated card-3d rounded-2xl p-6">
          <BookOpen className="w-6 h-6 text-gold-deep mb-3" />
          <h2 className="font-editorial text-xl font-bold">Vision</h2>
          <p className="text-sm text-navy/75 mt-2 leading-relaxed">
            Equitable higher education, career mentorship, and financial backing for every deserving student.
          </p>
        </Tilt3DCard>
        <Tilt3DCard maxTilt={6} className="card-ivory-elevated card-3d rounded-2xl p-6">
          <Users className="w-6 h-6 text-gold-deep mb-3" />
          <h2 className="font-editorial text-xl font-bold">Mission</h2>
          <p className="text-sm text-navy/75 mt-2 leading-relaxed">
            Unite alumni engineers, civil servants, doctors, and founders on one accountable digital platform.
          </p>
        </Tilt3DCard>
        <Tilt3DCard maxTilt={6} className="card-ivory-elevated card-3d rounded-2xl p-6">
          <Scale className="w-6 h-6 text-gold-deep mb-3" />
          <h2 className="font-editorial text-xl font-bold">Core Pillars</h2>
          <ul className="text-xs text-navy/80 mt-2.5 space-y-1.5">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-gold-deep shrink-0" />
              Merit &amp; need-based scholarships
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-gold-deep shrink-0" />
              1-on-1 GATE, UPSC &amp; RAS coaching
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-gold-deep shrink-0" />
              100% auditable donations &amp; receipts
            </li>
          </ul>
        </Tilt3DCard>
      </section>

      {/* Executive Committee */}
      <section className="py-10 bg-ivory-soft border-y border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="mb-6">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">Office Bearers</span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">Executive &amp; Advisory Desk</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {committee.map((c) => (
              <Tilt3DCard key={c.name} maxTilt={6} className="card-ivory card-3d rounded-xl p-5">
                <span className="inline-block px-2.5 py-0.5 rounded-full badge-gold text-[10px] font-bold mb-2.5">
                  {c.role}
                </span>
                <h3 className="font-editorial text-lg font-bold text-navy">{c.name}</h3>
                <p className="text-xs text-navy/60 mt-0.5">
                  {c.batch} · {c.city}
                </p>
                <p className="text-xs font-medium text-navy/80 mt-2">{c.focus}</p>
              </Tilt3DCard>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive 11-Role RBAC Inspector (Replaces Dense Table) */}
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              Separation of Powers
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
              Interactive 11-Role Permission Explorer
            </h2>
          </div>
          <Link href="/portal/admin" className="btn-navy px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-2">
            Open Admin ERP <ArrowRight className="w-3.5 h-3.5 text-gold" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 flex flex-wrap gap-2">
            {ALL_ADMIN_ROLES.map((role) => {
              const active = selectedRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                    active
                      ? "bg-navy text-gold shadow-md -translate-y-0.5"
                      : "bg-ivory-soft border border-navy/15 text-navy hover:border-gold"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {role}
                </button>
              );
            })}
          </div>

          <Tilt3DCard maxTilt={4} className="lg:col-span-7 card-ivory-elevated rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-navy/12 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gold-deep">
                  Selected Office Role
                </span>
                <h3 className="font-editorial text-xl font-bold text-navy">{selectedRole}</h3>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-navy text-gold text-xs font-bold">
                {ROLE_PERMISSIONS[selectedRole].length} Permissions
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {ROLE_PERMISSIONS[selectedRole].map((perm) => (
                <span
                  key={perm}
                  className="px-3 py-1 rounded-lg bg-ivory border border-gold/50 text-xs font-semibold text-navy"
                >
                  {perm.replaceAll("_", " ")}
                </span>
              ))}
            </div>
          </Tilt3DCard>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <CampusGallery />
      </section>
    </div>
  );
}
