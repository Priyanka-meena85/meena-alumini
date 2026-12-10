"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, BookOpen, Scale, Users, ArrowRight, CheckCircle2 } from "lucide-react";
import { ALL_ADMIN_ROLES, ROLE_PERMISSIONS } from "@/lib/rbac";

export default function AboutPage() {
  const committee = [
    { name: "Dr. Rajendra Prasad Meena", role: "President", batch: "2004 CSE", city: "Jaipur", focus: "Institutional Vision & Academic Policy" },
    { name: "Er. Mahesh Kumar Meena", role: "General Secretary", batch: "2008 EE", city: "Ajmer", focus: "Operations, PSU Desk & Welfare Coordination" },
    { name: "Vikram Singh Meena, RAS", role: "Vice President", batch: "2012 ME", city: "Udaipur", focus: "Civil Services Mentorship & Rural Outreach" },
    { name: "Ankita Meena", role: "Education Committee Chair", batch: "2017 IT", city: "Bengaluru", focus: "Scholarships & Women-in-Tech Fellowships" },
    { name: "Sunita Meena", role: "Entrepreneurship Coordinator", batch: "2015 ECE", city: "Kota", focus: "MSME Support & Founder Network" },
    { name: "CA / Audit Desk", role: "Honorary Treasurer & Auditor", batch: "Advisory", city: "Jaipur", focus: "Fund Utilization & Annual Audited Statements" },
  ];

  return (
    <div className="bg-ivory text-navy">
      {/* Header */}
      <section className="bg-navy text-ivory py-14 border-b-4 border-gold">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold">
            About the Association
          </span>
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold mt-2">
            Governance, Vision & Constitutional Mandate
          </h1>
          <p className="text-ivory/80 max-w-3xl mt-4 leading-relaxed">
            Built exclusively for the GT ECA Meena Educational &amp; Welfare Association (&ldquo;SANGAM—2026&rdquo;) to unite pass-out seniors, current seniors, and incoming engineering students through structured scholarships, emergency welfare support, mentorship, and transparent fund stewardship.
          </p>
        </div>
      </section>

      {/* Vision, Mission, Objectives */}
      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card-ivory-elevated rounded-2xl p-7">
          <BookOpen className="w-7 h-7 text-gold-deep mb-4" />
          <h2 className="font-editorial text-xl font-bold">Our Vision</h2>
          <p className="text-sm text-navy/75 mt-2.5 leading-relaxed">
            Ensure every deserving student connected with ECA and the broader community has equitable access to higher
            education, mentorship, and career opportunities without financial barriers.
          </p>
        </div>
        <div className="card-ivory-elevated rounded-2xl p-7">
          <Users className="w-7 h-7 text-gold-deep mb-4" />
          <h2 className="font-editorial text-xl font-bold">Our Mission</h2>
          <p className="text-sm text-navy/75 mt-2.5 leading-relaxed">
            Unite alumni engineers, civil servants, educators, doctors, and entrepreneurs on one accountable digital
            platform for scholarships, welfare aid, and mutual growth.
          </p>
        </div>
        <div className="card-ivory-elevated rounded-2xl p-7">
          <Scale className="w-7 h-7 text-gold-deep mb-4" />
          <h2 className="font-editorial text-xl font-bold">Core Objectives</h2>
          <ul className="text-sm text-navy/75 mt-2.5 space-y-1.5">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-gold-deep shrink-0 mt-0.5" />
              <span>Merit & need-based grants & exam fee assistance</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-gold-deep shrink-0 mt-0.5" />
              <span>1-on-1 career, GATE, UPSC & RAS mentorship</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-gold-deep shrink-0 mt-0.5" />
              <span>100% auditable donations & annual impact reports</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Executive Committee */}
      <section className="py-12 bg-ivory-soft border-y border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="mb-8">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">Office Bearers</span>
            <h2 className="font-editorial text-3xl font-bold mt-1">Executive & Advisory Committee</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {committee.map((c) => (
              <div key={c.name} className="card-ivory rounded-xl p-6">
                <span className="inline-block px-2.5 py-0.5 rounded-full badge-gold text-[11px] font-semibold mb-3">
                  {c.role}
                </span>
                <h3 className="font-editorial text-lg font-bold text-navy">{c.name}</h3>
                <p className="text-xs text-navy/65 mt-0.5">
                  {c.batch} · {c.city}
                </p>
                <p className="text-sm text-navy/80 mt-3">{c.focus}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Constitutional Governance & RBAC Matrix */}
      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              Constitution & Separation of Powers
            </span>
            <h2 className="font-editorial text-3xl font-bold mt-1">
              11-Role Permission Architecture & Audit Accountability
            </h2>
          </div>
          <Link href="/portal/admin" className="btn-navy px-5 py-2.5 rounded-md text-xs inline-flex items-center gap-2">
            Inspect Live Admin ERP <ArrowRight className="w-3.5 h-3.5 text-gold" />
          </Link>
        </div>

        <div className="overflow-x-auto rounded-xl border border-navy/15 bg-ivory">
          <table className="w-full text-left text-sm">
            <thead className="bg-navy text-ivory text-xs uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Committee Role</th>
                <th className="px-5 py-3.5">Authorized Permissions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {ALL_ADMIN_ROLES.map((role) => (
                <tr key={role} className="hover:bg-ivory-soft">
                  <td className="px-5 py-3.5 font-semibold text-navy whitespace-nowrap flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-gold-deep" />
                    {role}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {ROLE_PERMISSIONS[role].map((perm) => (
                        <span
                          key={perm}
                          className="px-2 py-0.5 rounded bg-gold/15 border border-gold/40 text-[11px] font-medium text-navy"
                        >
                          {perm.replaceAll("_", " ")}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
