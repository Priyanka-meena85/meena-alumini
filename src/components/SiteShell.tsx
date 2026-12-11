"use client";

import React, { useEffect, useState } from "react";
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
  Award,
  HeartHandshake,
  Landmark,
  Search,
} from "lucide-react";
import { usePlatform } from "./PlatformContext";
import { UI_COPY } from "@/lib/i18n";
import { EcaLogo } from "./EcaLogo";
import { GlobalSearchModal } from "./GlobalSearchModal";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { language, setLanguage, session } = usePlatform();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const t = UI_COPY[language];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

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
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-md focus:bg-gold focus:text-navy focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Top Institutional Announcement Bar */}
      <div className="no-print bg-navy text-ivory border-b border-gold/30 text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gold text-navy font-semibold tracking-wide uppercase text-[10px] shrink-0">
              Notice
            </span>
            <p className="text-ivory/90 font-medium leading-snug truncate sm:whitespace-normal">{t.announcement}</p>
          </div>
          <div className="flex items-center gap-3 text-ivory/80 shrink-0 ml-auto">
            <Link href="/verify" className="hover:text-gold transition-colors whitespace-nowrap">
              Verify QR
            </Link>
            <span className="text-gold/50">|</span>
            <Link href="/education" className="hover:text-gold transition-colors underline underline-offset-4 whitespace-nowrap">
              Apply Now
            </Link>
            <span className="text-gold/50">|</span>
            <button
              type="button"
              onClick={() => setLanguage(language === "en" ? "hi" : "en")}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded border border-gold/50 text-gold hover:bg-gold hover:text-navy transition-colors font-medium cursor-pointer whitespace-nowrap"
              aria-label="Toggle language between English and Hindi"
            >
              <Languages className="w-3.5 h-3.5" />
              {language === "en" ? "हिंदी" : "English"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Sticky Navigation */}
      <header className="no-print sticky top-0 z-40 bg-ivory/95 backdrop-blur-md shadow-[0_2px_16px_rgba(11,50,112,0.08)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-[72px] gap-3">
            {/* Brand Emblem */}
            <Link href="/" className="flex items-center gap-2 sm:gap-2.5 min-w-0 group">
              <EcaLogo size={42} className="sm:w-[46px] sm:h-[46px] transition-transform group-hover:scale-105" />
              <div className="leading-tight min-w-0">
                <span className="block font-editorial font-extrabold text-sm sm:text-base xl:text-lg text-navy tracking-tight truncate">
                  ECA MEENA
                </span>
                <span className="block h-[2px] w-full rounded-full bg-gold my-0.5" />
                <span className="block text-[9px] sm:text-[9.5px] uppercase tracking-[0.1em] text-gold-deep font-bold truncate">
                  Educational &amp; Welfare Association
                </span>
              </div>
            </Link>

            {/* Desktop Public Links */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-0.5 xl:gap-1 bg-ivory-soft/90 border border-navy/10 rounded-xl p-1"
            >
              {publicLinks.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-2.5 xl:px-3 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-all ${
                      active
                        ? "bg-navy text-ivory shadow-sm"
                        : "text-navy/80 hover:text-navy hover:bg-navy/5"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Right Experience Switcher Buttons (also visible on iPad portrait md+) */}
            <div className="hidden md:flex items-center gap-2 shrink-0 ml-auto lg:ml-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search scholarships, members, events, chapters (Ctrl+K)"
                title="Quick Search (Ctrl+K)"
                className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg text-xs font-semibold border border-navy/20 text-navy hover:border-gold hover:bg-gold/10 transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-gold-deep" />
                <span className="hidden xl:inline text-[11px] text-navy/70">⌘K</span>
              </button>
              <Link
                href="/portal/member"
                className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors ${
                  pathname.startsWith("/portal/member")
                    ? "bg-gold text-navy border-gold shadow-sm"
                    : "border-navy/25 text-navy hover:border-gold hover:bg-gold/15"
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xl:inline">{t.nav.memberPortal}</span>
                <span className="xl:hidden">Member Portal</span>
                {session?.kind === "member" && (
                  <span className="w-1.5 h-1.5 rounded-full bg-gold" title="Verified Member Session" />
                )}
              </Link>
              <Link
                href="/portal/admin"
                className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  pathname.startsWith("/portal/admin")
                    ? "bg-gold text-navy shadow-sm"
                    : "bg-navy text-ivory hover:bg-navy-deep border border-gold/40"
                }`}
              >
                <ShieldCheck className={`w-3.5 h-3.5 shrink-0 ${pathname.startsWith("/portal/admin") ? "text-navy" : "text-gold"}`} />
                <span>{t.nav.adminErp}</span>
                {session?.kind === "admin" && (
                  <span className="w-1.5 h-1.5 rounded-full bg-gold" title="Verified Officer Session" />
                )}
              </Link>
            </div>

            {/* Mobile Search + Hamburger */}
            <div className="lg:hidden flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="md:hidden p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-navy/20 text-navy hover:bg-navy/5 cursor-pointer shrink-0"
                aria-label="Open platform search"
              >
                <Search className="w-4 h-4 text-gold-deep" />
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen((o) => !o)}
                className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-navy/20 text-navy hover:bg-navy/5 cursor-pointer shrink-0"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile / iPad Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-navy/10 bg-ivory px-4 py-4 space-y-3 shadow-lg max-h-[calc(100dvh-76px)] overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {publicLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive(item.href) ? "bg-navy text-ivory" : "text-navy hover:bg-navy/5"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/verify"
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive("/verify") ? "bg-navy text-ivory" : "text-navy hover:bg-navy/5"
                }`}
              >
                Verify QR / Receipt
              </Link>
            </div>
            <div className="pt-3 border-t border-navy/10 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Link
                href="/portal/member"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold bg-gold text-navy"
              >
                <UserCheck className="w-3.5 h-3.5" />
                {t.nav.memberPortal}
              </Link>
              <Link
                href="/portal/admin"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold bg-navy text-ivory border border-gold/40"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-gold" />
                {t.nav.adminErp}
              </Link>
            </div>
          </div>
        )}
        <div className="h-[3px] w-full logo-ribbon" aria-hidden="true" />
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1">{children}</main>

      {/* Institutional Footer */}
      <footer className="no-print bg-navy text-ivory border-t-4 border-gold">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            <div>
              <div className="flex items-center gap-3.5 mb-4">
                <EcaLogo size={56} />
                <div>
                  <h3 className="font-editorial font-bold text-lg text-ivory">GT ECA Meena Association</h3>
                  <p className="text-xs text-gold uppercase tracking-wider">Educational &amp; Welfare Association</p>
                </div>
              </div>
              <p className="text-sm text-ivory/75 leading-relaxed mb-4">
                Complementary educational development, student scholarship, mentorship, and transparent social welfare
                platform connecting GT ECA Meena students, alumni, officers, and professionals.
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
                  <span>Badliya Chouraha, NH-8, Ajmer, Rajasthan 305025</span>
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
                  href="/verify/SGM-2022-0449"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-gold hover:underline"
                >
                  Verify a Member ID / Certificate QR →
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-ivory/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ivory/65 pb-20 md:pb-0">
            <p>
              © 2026 GT ECA Meena Educational &amp; Welfare Association. Built with strict privacy &amp; role-based governance.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/privacy" className="hover:text-gold transition-colors">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-gold transition-colors">
                Terms &amp; Charter
              </Link>
              <span className="text-ivory/80">
                &ldquo;Jai Meenesh&rdquo; · SANGAM—2026
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Quick-Action Bar (iPhone / Android Safe-Area Aware) */}
      <nav
        aria-label="Mobile quick actions"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 bg-navy/95 backdrop-blur-md text-ivory border-t border-gold/50 grid grid-cols-4 text-[11px] font-semibold pb-safe shadow-[0_-4px_20px_rgba(13,22,62,0.28)]"
      >
        <Link
          href="/education"
          className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
            isActive("/education") ? "text-gold" : "text-ivory/85 hover:text-gold"
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Scholarships</span>
        </Link>
        <Link
          href="/welfare"
          className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 border-l border-ivory/10 transition-colors ${
            isActive("/welfare") ? "text-gold" : "text-ivory/85 hover:text-gold"
          }`}
        >
          <HeartHandshake className="w-4 h-4" />
          <span>Welfare Aid</span>
        </Link>
        <Link
          href="/portal/member"
          className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 border-l border-ivory/10 transition-colors ${
            isActive("/portal/member") ? "text-gold" : "text-gold/95"
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Member ID</span>
        </Link>
        <Link
          href="/donate"
          className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 border-l border-ivory/10 transition-colors ${
            isActive("/donate") ? "text-gold" : "text-ivory/85 hover:text-gold"
          }`}
        >
          <Landmark className="w-4 h-4" />
          <span>Donate</span>
        </Link>
      </nav>
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
