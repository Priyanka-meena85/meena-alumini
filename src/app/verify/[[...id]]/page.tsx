"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { QrCodeMatrix } from "@/components/QrCodeMatrix";
import { EcaLogo } from "@/components/EcaLogo";
import { findPublicVerificationMatch, type PublicVerificationMatch } from "@/lib/sanitize";

type VerificationMatch = PublicVerificationMatch;

export default function PublicVerifyPage() {
  const params = useParams<{ id?: string[] | string }>();
  const router = useRouter();
  const { db, isLoaded } = usePlatform();

  const decodedId = useMemo(() => {
    const rawSegments = Array.isArray(params?.id)
      ? params.id
      : typeof params?.id === "string"
      ? [params.id]
      : [];
    return rawSegments
      .map((seg) => {
        try {
          return decodeURIComponent(seg);
        } catch {
          return seg;
        }
      })
      .join("/")
      .trim();
  }, [params?.id]);

  const [lookupCode, setLookupCode] = useState(decodedId);
  const [remoteMatch, setRemoteMatch] = useState<VerificationMatch | null>(null);

  useEffect(() => {
    setLookupCode(decodedId);
  }, [decodedId]);

  const localMatch = useMemo(
    () => findPublicVerificationMatch(db, decodedId),
    [db, decodedId]
  );

  useEffect(() => {
    if (!decodedId) {
      setRemoteMatch(null);
      return;
    }
    let cancelled = false;
    void fetch(`/api/verify?code=${encodeURIComponent(decodedId)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { match?: VerificationMatch | null } | null) => {
        if (!cancelled) {
          setRemoteMatch(data?.match ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) setRemoteMatch(null);
      });
    return () => {
      cancelled = true;
    };
  }, [decodedId]);

  const match = localMatch ?? remoteMatch;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupCode.trim();
    if (!cleaned) return;
    router.push(`/verify/${encodeURIComponent(cleaned)}`);
  };

  const quickExamples = [
    { label: "SANGAM Batch 2022–26", code: "SGM-2022-0449" },
    { label: "SANGAM Batch 1998", code: "SGM-1998-0001" },
  ];

  return (
    <div className="bg-ivory text-navy min-h-screen">
      {/* Header */}
      <section className="bg-navy text-ivory py-10 border-b-4 border-gold">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-gold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Public Authenticity Ledger
              </span>
              <h1 className="font-editorial text-3xl sm:text-4xl font-bold mt-2">
                QR Identity &amp; Certificate Verification
              </h1>
              <p className="text-ivory/80 mt-2 text-sm sm:text-base max-w-2xl">
                Verify ECA Meena Association Membership IDs, Scholarship Receipts, Event QR Passes, and Audited
                Donation Receipts while preserving member privacy.
              </p>
            </div>
            <Link href="/portal/member" className="btn-outline-ivory px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2">
              <ArrowLeft className="w-3.5 h-3.5 text-gold" />
              Back to Member Portal
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Verification Search Bar */}
      <section className="bg-ivory-soft border-b border-navy/15 py-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="flex items-center gap-2.5 flex-1 bg-ivory border border-navy/25 rounded-xl px-4 py-2.5 focus-within:border-gold">
              <Search className="w-4 h-4 text-gold-deep shrink-0" />
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="Enter Member ID, Scholarship Receipt, Event Pass, or Donation Receipt..."
                className="w-full bg-transparent text-sm font-medium text-navy placeholder:text-navy/45 focus:outline-none"
              />
            </div>
            <button type="submit" className="btn-gold px-6 py-2.5 rounded-xl text-xs sm:text-sm shrink-0 cursor-pointer">
              Verify Record
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-navy/65 font-semibold">Sample Codes:</span>
            {quickExamples.map((ex) => (
              <button
                key={ex.code}
                type="button"
                onClick={() => {
                  setLookupCode(ex.code);
                  router.push(`/verify/${encodeURIComponent(ex.code)}`);
                }}
                className="px-2.5 py-1 rounded-md bg-ivory border border-navy/15 hover:border-gold text-navy font-mono text-[11px] cursor-pointer transition-colors"
              >
                {ex.label}: {ex.code}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Official Verification Seal Output */}
      <section className="py-10 max-w-5xl mx-auto px-4 sm:px-6">
        {!isLoaded && (
          <div className="mb-6 card-ivory-elevated rounded-xl px-4 py-3 text-xs text-navy/75">
            Checking institutional registry...
          </div>
        )}

        {match ? (
          <div className="card-ivory rounded-3xl border-2 border-gold shadow-xl overflow-hidden">
            {/* Top Navy & Gold Official Seal Banner */}
            <div className="bg-navy text-ivory p-6 sm:p-8 border-b-4 border-gold">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <EcaLogo size={56} />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold text-navy text-xs font-bold uppercase tracking-wider">
                        <BadgeCheck className="w-4 h-4" />
                        {match.isVerified ? "Official Seal · Verified" : "Official Registry Record"}
                      </span>
                      <span className="badge-gold-on-navy px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
                        {match.categoryLabel}
                      </span>
                    </div>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-ivory pt-1">
                      {match.holderName}
                    </h2>
                    <p className="text-sm text-ivory/80">{match.subtitle}</p>
                    <p className="text-xs text-gold font-semibold">{match.statusLabel}</p>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-2 shrink-0 bg-navy-deep/80 p-3 rounded-2xl border border-gold/40">
                  <QrCodeMatrix value={match.code} size={96} inverted />
                  <span className="font-mono text-[11px] font-bold text-gold">{match.code}</span>
                </div>
              </div>
            </div>

            {/* Verified Public Metadata Grid */}
            <div className="p-6 sm:p-8 space-y-6 bg-ivory">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {match.metaRows.map((row) => (
                  <div key={row.label} className="card-ivory-elevated rounded-xl p-4">
                    <p className="text-[11px] uppercase tracking-wider font-bold text-navy/60">{row.label}</p>
                    <p className="text-sm font-bold text-navy mt-1 break-words">{row.value}</p>
                  </div>
                ))}
              </div>

              {/* Privacy Safeguard Notice */}
              <div className="bg-ivory-soft border border-navy/15 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-gold-deep shrink-0 mt-0.5" />
                  <div className="text-xs text-navy/80 leading-relaxed">
                    <strong className="text-navy block mb-0.5">
                      Privacy-Protected Public Verification
                    </strong>
                    Personal phone numbers, residential addresses, private emails, and family income declarations are
                    strictly masked on public QR verification pages.
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy shrink-0">
                  <Sparkles className="w-4 h-4 text-gold-deep" />
                  Issued {match.issueDate}
                </span>
              </div>

              {match.isVerified && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-navy/10 text-xs">
                  <span className="font-semibold text-navy/75">
                    Share official verification link:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                        `${typeof window !== "undefined" ? window.location.origin : "https://meena-alumini.vercel.app"}/verify/${encodeURIComponent(match.code)}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-navy text-ivory font-semibold hover:bg-navy-deep"
                    >
                      Share on LinkedIn
                    </a>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `Verified GT ECA Meena Credential (${match.code}): ${typeof window !== "undefined" ? window.location.origin : "https://meena-alumini.vercel.app"}/verify/${encodeURIComponent(match.code)}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg border border-gold bg-gold/20 text-navy font-semibold hover:bg-gold/35"
                    >
                      Share on WhatsApp
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : decodedId ? (
          <div className="card-ivory rounded-3xl p-8 sm:p-10 border-2 border-navy/20 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-navy text-gold border border-gold mx-auto flex items-center justify-center">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h2 className="font-editorial text-2xl font-bold text-navy">
              No Verified Record Found for &ldquo;{decodedId}&rdquo;
            </h2>
            <p className="text-sm text-navy/75 max-w-xl mx-auto leading-relaxed">
              The code entered does not match an active Member ID, Scholarship Receipt Code, Event QR Pass, or
              Contribution Receipt in the ECA Meena Association ledger. Please double-check the code or try one of the
              sample codes above.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Link href="/portal/member" className="btn-navy px-5 py-2.5 rounded-xl text-xs">
                Go to Member Portal
              </Link>
              <Link href="/community" className="btn-outline-navy px-5 py-2.5 rounded-xl text-xs">
                Browse Public Directory
              </Link>
            </div>
          </div>
        ) : (
          <div className="card-ivory rounded-3xl p-8 sm:p-10 border-2 border-gold/40 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-navy text-gold border border-gold mx-auto flex items-center justify-center">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="font-editorial text-2xl font-bold text-navy">
              Enter a Verification Code Above
            </h2>
            <p className="text-sm text-navy/75 max-w-xl mx-auto leading-relaxed">
              Search any Member ID, Scholarship Receipt Code, Event Pass, or Audited Donation Receipt—or click one of the
              sample codes above to preview a verified record.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
