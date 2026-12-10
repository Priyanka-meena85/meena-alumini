"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  ShieldCheck,
  UserCheck,
  Languages,
  ArrowUpRight,
  MapPin,
  Mail,
  Phone,
} from "lucide-react";
import { usePlatform } from "./PlatformContext";
import { UI_COPY } from "@/lib/i18n";
import { EcaLogo } from "./EcaLogo";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { language, setLanguage } = usePlatform();
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = UI_COPY[language];

  const publicLinks = [
    { href: "/", label: t.nav.home },
    { href: "/about", label: t.nav.about },
    { href: "/education", label: t.nav.education },
    { href: "/welfare", label: t.nav.welfare },
    { href: "/community", label: t.nav.community },
    { href: "/opportunities", label: t.nav.opportunities },
    { href: "/donate", label: t.nav.donate },
  ];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-navy">
      {/* Top Institutional Announcement Bar */}
      <div className="no-print bg-navy text-ivory border-b border-gold/30 text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gold text-navy font-semibold tracking-wide uppercase text-[10px]">
              Notice
            </span>
            <p className="text-ivory/90 font-medium leading-snug">{t.announcement}</p>
          </div>
          <div className="flex items-center gap-3 text-ivory/80">
            <Link href="/education" className="hover:text-gold transition-colors underline underline-offset-4">
              Apply Now
            </Link>
            <span className="text-gold/50">|</span>
            <button
              type="button"
              onClick={() => setLanguage(language === "en" ? "hi" : "en")}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded border border-gold/50 text-gold hover:bg-gold hover:text-navy transition-colors font-medium cursor-pointer"
              aria-label="Toggle language between English and Hindi"
            >
              <Languages className="w-3.5 h-3.5" />
              {language === "en" ? "हिंदी" : "English"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Sticky Navigation */}
      <header className="no-print sticky top-0 z-40 bg-ivory/95 backdrop-blur border-b border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-20 gap-4">
            {/* Brand Emblem */}
            <Link href="/" className="flex items-center gap-3 shrink-0 group">
              <EcaLogo size={50} className="transition-transform group-hover:scale-105" />
              <div className="leading-tight">
                <span className="block font-editorial font-bold text-base sm:text-lg text-navy tracking-tight">
                  ECA Meena Association
                </span>
                <span className="block text-[11px] uppercase tracking-[0.14em] text-navy/65 font-semibold">
                  GECA Ajmer · Educational & Welfare Platform
                </span>
              </div>
            </Link>

            {/* Desktop Public Links */}
            <nav className="hidden xl:flex items-center gap-1">
              {publicLinks.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      active
                        ? "bg-navy text-ivory"
                        : "text-navy/80 hover:text-navy hover:bg-navy/5"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Right Experience Switcher Buttons */}
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              <Link
                href="/portal/member"
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors ${
                  pathname.startsWith("/portal/member")
                    ? "bg-gold text-navy border-gold"
                    : "border-navy/25 text-navy hover:border-gold hover:bg-gold/15"
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                {t.nav.memberPortal}
              </Link>
              <Link
                href="/portal/admin"
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
                  pathname.startsWith("/portal/admin")
                    ? "bg-gold text-navy"
                    : "bg-navy text-ivory hover:bg-navy-deep border border-gold/40"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-gold" />
                {t.nav.adminErp}
              </Link>
            </div>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="xl:hidden p-2 rounded-md border border-navy/20 text-navy hover:bg-navy/5 cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="xl:hidden border-t border-navy/10 bg-ivory px-4 py-4 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {publicLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2.5 rounded-md text-sm font-medium ${
                    isActive(item.href) ? "bg-navy text-ivory" : "text-navy hover:bg-navy/5"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-navy/10 flex flex-wrap gap-2">
              <Link
                href="/portal/member"
                onClick={() => setMobileOpen(false)}
                className="flex-1 min-w-[160px] text-center px-3 py-2.5 rounded-md text-xs font-semibold bg-gold text-navy"
              >
                {t.nav.memberPortal}
              </Link>
              <Link
                href="/portal/admin"
                onClick={() => setMobileOpen(false)}
                className="flex-1 min-w-[160px] text-center px-3 py-2.5 rounded-md text-xs font-semibold bg-navy text-ivory border border-gold/40"
              >
                {t.nav.adminErp}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Institutional Footer */}
      <footer className="no-print bg-navy text-ivory border-t-4 border-gold">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            <div>
              <div className="flex items-center gap-3.5 mb-4">
                <EcaLogo size={56} />
                <div>
                  <h3 className="font-editorial font-bold text-lg text-ivory">ECA Meena Association</h3>
                  <p className="text-xs text-gold uppercase tracking-wider">GECA Ajmer Community Portal</p>
                </div>
              </div>
              <p className="text-sm text-ivory/75 leading-relaxed mb-4">
                Complementary educational development, student scholarship, mentorship, and transparent social welfare
                platform connecting Engineering College Ajmer Meena students, alumni, and professionals.
              </p>
              <p className="text-xs text-gold/90 italic">
                &ldquo;One Association. One Digital Platform. Unlimited Opportunities.&rdquo;
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-sm uppercase tracking-wider text-gold mb-4">
                Education & Welfare
              </h4>
              <ul className="space-y-2.5 text-sm text-ivory/80">
                <li>
                  <Link href="/education" className="hover:text-gold transition-colors">
                    Scholarship Management & Finder
                  </Link>
                </li>
                <li>
                  <Link href="/welfare" className="hover:text-gold transition-colors">
                    Student Assistance & Emergency Aid
                  </Link>
                </li>
                <li>
                  <Link href="/welfare#women-empowerment" className="hover:text-gold transition-colors">
                    Women & Girls Empowerment Wing
                  </Link>
                </li>
                <li>
                  <Link href="/education#learning-centre" className="hover:text-gold transition-colors">
                    GATE / UPSC / RAS Learning Centre
                  </Link>
                </li>
                <li>
                  <Link href="/donate" className="hover:text-gold transition-colors">
                    Public Fund Transparency & Audit
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-sm uppercase tracking-wider text-gold mb-4">
                Community & Portals
              </h4>
              <ul className="space-y-2.5 text-sm text-ivory/80">
                <li>
                  <Link href="/community" className="hover:text-gold transition-colors">
                    Verified Member & Alumni Directory
                  </Link>
                </li>
                <li>
                  <Link href="/community#mentorship" className="hover:text-gold transition-colors">
                    1-on-1 Mentorship & Expert Network
                  </Link>
                </li>
                <li>
                  <Link href="/opportunities" className="hover:text-gold transition-colors">
                    Referrals, Jobs & Annual Events
                  </Link>
                </li>
                <li>
                  <Link href="/portal/member" className="hover:text-gold transition-colors inline-flex items-center gap-1">
                    Digital ID Card & Student Portal <ArrowUpRight className="w-3.5 h-3.5 text-gold" />
                  </Link>
                </li>
                <li>
                  <Link href="/portal/admin" className="hover:text-gold transition-colors inline-flex items-center gap-1">
                    Committee Administration ERP <ArrowUpRight className="w-3.5 h-3.5 text-gold" />
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-sm uppercase tracking-wider text-gold mb-4">
                Chapter & Verification Desk
              </h4>
              <ul className="space-y-3 text-sm text-ivory/80">
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                  <span>Badliya Chouraha, NH-8, Near Engineering College Ajmer, Ajmer, Rajasthan 305025</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-gold shrink-0" />
                  <span>desk@ecameena.org</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-gold shrink-0" />
                  <span>+91 145 297 0108 (Student Helpdesk)</span>
                </li>
              </ul>
              <div className="mt-4 pt-4 border-t border-ivory/15">
                <Link
                  href="/verify/ECAM-2026-0108"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-gold hover:underline"
                >
                  Verify a Member ID / Certificate QR →
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-ivory/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ivory/65">
            <p>
              © 2026 ECA Meena Educational & Welfare Association. Built with strict privacy & role-based governance.
            </p>
            <p>
              Independent Alumni & Community Welfare Platform complementing{" "}
              <span className="text-ivory/90">ecajmer.ac.in</span> &{" "}
              <span className="text-ivory/90">aaeca.org.in</span>.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
