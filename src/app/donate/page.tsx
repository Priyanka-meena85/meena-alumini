"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  HeartHandshake,
  ShieldCheck,
  Landmark,
  Users,
  Printer,
  CheckCircle2,
  CreditCard,
  Smartphone,
  Building,
  ExternalLink,
  FileCheck2,
  Lock,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { QrCodeMatrix } from "@/components/QrCodeMatrix";
import { ChaptersAndLeaderboard } from "@/components/ChaptersAndLeaderboard";
import { UI_COPY } from "@/lib/i18n";
import { DonationRecord } from "@/lib/types";

const FUNDS: DonationRecord["fund"][] = [
  "Scholarship Fund",
  "Student Emergency Fund",
  "Education Development Fund",
  "General Welfare Fund",
  "Girls Empowerment Fund",
];

const PRESET_AMOUNTS = [1100, 2500, 5100, 11000];

const PAYMENT_MODES: Array<{
  mode: DonationRecord["paymentMode"];
  label: string;
  hint: string;
}> = [
  { mode: "UPI", label: "UPI", hint: "Instant UPI QR / VPA: ecameena.welfare@sbi" },
  { mode: "Card / Razorpay", label: "Card / Razorpay", hint: "Debit, Credit & NetBanking gateway" },
  { mode: "Bank Transfer", label: "Bank Transfer", hint: "NEFT / IMPS to Association Corpus A/C" },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function DonatePage() {
  const { db, activeMemberId, language, mutatePlatform, notify } = usePlatform();
  const dt = UI_COPY[language].pages.donate;

  const activeMember = useMemo(
    () => db.members.find((m) => m.id === activeMemberId),
    [db.members, activeMemberId]
  );

  // Checkout state
  const [selectedFund, setSelectedFund] = useState<DonationRecord["fund"]>("Scholarship Fund");
  const [amountInr, setAmountInr] = useState<number>(2500);
  const [customAmount, setCustomAmount] = useState<string>("2500");
  const [paymentMode, setPaymentMode] = useState<DonationRecord["paymentMode"]>("UPI");
  const [donorName, setDonorName] = useState<string>(activeMember?.fullName ?? "");
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [purposeNote, setPurposeNote] = useState<string>("Community Education & Welfare Contribution");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Active printable receipt
  const [activeReceipt, setActiveReceipt] = useState<DonationRecord | null>(null);

  // Aggregate metrics from fundSummaries
  const totals = useMemo(() => {
    const totalCollected = db.fundSummaries.reduce((sum, f) => sum + f.collectedInr, 0);
    const totalUtilized = db.fundSummaries.reduce((sum, f) => sum + f.utilizedInr, 0);
    const totalBeneficiaries = db.fundSummaries.reduce((sum, f) => sum + f.beneficiariesCount, 0);
    const utilizationPct = totalCollected > 0 ? Math.round((totalUtilized / totalCollected) * 100) : 0;
    return { totalCollected, totalUtilized, totalBeneficiaries, utilizationPct };
  }, [db.fundSummaries]);

  const handlePresetSelect = (amt: number) => {
    setAmountInr(amt);
    setCustomAmount(String(amt));
  };

  const handleCustomAmountChange = (val: string) => {
    setCustomAmount(val);
    const parsed = Number(val);
    if (!Number.isNaN(parsed)) {
      setAmountInr(parsed);
    }
  };

  const handleDonateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanAmount = Math.round(Number(customAmount));
    if (Number.isNaN(cleanAmount) || cleanAmount < 100) {
      setFormError("Minimum contribution amount is ₹100.");
      return;
    }

    const effectiveDonorName = isAnonymous
      ? donorName.trim().length >= 2
        ? donorName.trim()
        : "Anonymous Well-Wisher"
      : donorName.trim();

    if (!isAnonymous && effectiveDonorName.length < 2) {
      setFormError("Please enter your full name (or choose Anonymous Contribution).");
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    let verifiedPurposeNote = purposeNote.trim() || "Community Education & Welfare Contribution";

    if (paymentMode === "Card / Razorpay") {
      try {
        const orderRes = await fetch("/api/payments/razorpay", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amountInr: cleanAmount,
            fund: selectedFund,
            donorName: effectiveDonorName,
          }),
        });
        const orderJson = (await orderRes.json()) as {
          configured?: boolean;
          keyId?: string;
          order?: { id: string; amount: number; currency: string };
          error?: string;
        };

        if (orderJson.configured && orderJson.keyId && orderJson.order) {
          await new Promise<void>((resolve, reject) => {
            const win = window as unknown as {
              Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
            };
            const launch = () => {
              if (!win.Razorpay) {
                reject(new Error("Razorpay checkout script unavailable."));
                return;
              }
              const rzp = new win.Razorpay({
                key: orderJson.keyId,
                amount: orderJson.order!.amount,
                currency: orderJson.order!.currency,
                name: "GT ECA Meena Association",
                description: selectedFund,
                order_id: orderJson.order!.id,
                theme: { color: "#142157" },
                handler: async (resp: {
                  razorpay_order_id: string;
                  razorpay_payment_id: string;
                  razorpay_signature: string;
                }) => {
                  const verifyRes = await fetch("/api/payments/razorpay", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(resp),
                  });
                  if (!verifyRes.ok) {
                    reject(new Error("Payment signature verification failed."));
                    return;
                  }
                  verifiedPurposeNote = `${verifiedPurposeNote} (Razorpay Ref: ${resp.razorpay_payment_id})`;
                  resolve();
                },
                modal: {
                  ondismiss: () => reject(new Error("Payment checkout dismissed.")),
                },
              });
              rzp.open();
            };

            if (win.Razorpay) {
              launch();
            } else {
              const s = document.createElement("script");
              s.src = "https://checkout.razorpay.com/v1/checkout.js";
              s.onload = launch;
              s.onerror = () => reject(new Error("Failed to load Razorpay gateway."));
              document.body.appendChild(s);
            }
          });
        }
      } catch (err) {
        setIsSubmitting(false);
        setFormError(err instanceof Error ? err.message : "Payment could not be verified.");
        return;
      }
    }

    const res = await mutatePlatform("create_donation", {
      donorName: effectiveDonorName,
      isAnonymous,
      fund: selectedFund,
      amountInr: cleanAmount,
      paymentMode,
      purposeNote: verifiedPurposeNote,
    });

    setIsSubmitting(false);
    if (res.ok) {
      const created = res.data?.donation as DonationRecord | undefined;
      if (created) {
        setActiveReceipt(created);
      }
      notify(`Thank you! Contribution of ${formatInr(cleanAmount)} recorded for ${selectedFund}.`);
    } else {
      setFormError(res.error ?? "Unable to record contribution.");
    }
  };

  return (
    <div className="bg-ivory text-navy">
      {/* Hero Banner */}
      <section className="no-print bg-navy hero-3d-grid text-ivory py-12 border-b-4 border-gold relative overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full badge-gold-on-navy text-[11px] font-bold uppercase tracking-[0.16em]">
                <HeartHandshake className="w-3.5 h-3.5 text-gold" />
                {dt.badge}
              </span>
              <h1 className="font-editorial text-3xl sm:text-5xl font-bold mt-3 leading-tight">
                {dt.headline}
              </h1>
              <p className="text-sm sm:text-base text-ivory/80 mt-2.5">
                {dt.subtext}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="rounded-xl bg-navy-deep/85 border border-gold/35 px-4 py-3 text-center">
                <p className="font-editorial text-xl sm:text-2xl font-bold text-gold">
                  {formatInr(totals.totalCollected)}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-ivory/75 mt-0.5">Total Collected</p>
              </div>
              <div className="rounded-xl bg-navy-deep/85 border border-gold/35 px-4 py-3 text-center">
                <p className="font-editorial text-xl sm:text-2xl font-bold text-gold">
                  {formatInr(totals.totalUtilized)}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-ivory/75 mt-0.5">Total Utilized</p>
              </div>
              <div className="rounded-xl bg-navy-deep/85 border border-gold/35 px-4 py-3 text-center">
                <p className="font-editorial text-xl sm:text-2xl font-bold text-gold">
                  {totals.totalBeneficiaries}+
                </p>
                <p className="text-[10px] uppercase tracking-wider text-ivory/75 mt-0.5">Beneficiaries</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. Public Impact & Transparency Dashboard */}
      <section className="no-print py-14 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              Audited Financial Transparency
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
              Public Impact & Fund Utilization Dashboard
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-navy text-ivory border border-gold/40 text-xs font-medium">
            <ShieldCheck className="w-4 h-4 text-gold shrink-0" />
            <span>Overall Disbursement Rate: {totals.utilizationPct}%</span>
          </div>
        </div>

        {/* Governance & 80G Statutory Note */}
        <div className="rounded-xl bg-ivory-soft border border-gold/60 px-5 py-4 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Lock className="w-4 h-4 text-gold-deep shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-navy/85 space-y-1">
              <p className="font-medium">
                Only authorized &amp; anonymized financial summaries are published; verify every receipt publicly.
              </p>
              <p className="text-xs text-navy/65">
                Statutory Disclosure: Consult the Office of the Treasurer for current 12A / 80G exemption certificate status and annual audit statements before claiming tax deductions.
              </p>
            </div>
          </div>
          <Link
            href="/verify"
            className="text-xs font-bold text-navy hover:text-gold-deep underline underline-offset-4 shrink-0 inline-flex items-center gap-1"
          >
            Verify Official Receipt <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="mb-10">
          <ChaptersAndLeaderboard />
        </div>

        {/* Per-Fund Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {db.fundSummaries.map((item) => {
            const pct = item.collectedInr > 0 ? Math.min(100, Math.round((item.utilizedInr / item.collectedInr) * 100)) : 0;
            return (
              <div
                key={item.fund}
                className="card-ivory rounded-2xl p-6 flex flex-col justify-between border border-navy/15"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full badge-gold text-[11px] font-semibold">
                      {pct}% Utilized
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-navy/75">
                      <Users className="w-3.5 h-3.5 text-gold-deep" />
                      {item.beneficiariesCount} Beneficiaries
                    </span>
                  </div>

                  <h3 className="font-editorial text-xl font-bold text-navy mt-3">{item.fund}</h3>
                  <p className="text-xs text-navy/75 mt-1.5 leading-relaxed">{item.description}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-navy/10 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-navy/70">Utilized / Collected</span>
                    <span className="font-bold text-navy">
                      {formatInr(item.utilizedInr)} / {formatInr(item.collectedInr)}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-navy/12 overflow-hidden border border-navy/10">
                    <div
                      className="h-full rounded-full bg-gold transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Online Contribution & Printable Receipt */}
      <section className="py-14 bg-ivory-soft border-y border-navy/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Checkout Form */}
            <div className="no-print lg:col-span-7 card-ivory rounded-2xl p-6 sm:p-8 border border-navy/15 shadow-sm">
              <div className="border-b border-navy/12 pb-4 mb-6">
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
                  Online Contribution Desk
                </span>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
                  {dt.formHeading}
                </h2>
              </div>

              <form onSubmit={handleDonateSubmit} className="space-y-6">
                {formError && (
                  <div className="rounded-lg bg-gold/15 border border-gold px-4 py-3 text-xs font-semibold text-navy">
                    {formError}
                  </div>
                )}

                {/* Fund Selection */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-2">
                    1. Select Welfare or Scholarship Fund
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {FUNDS.map((fund) => (
                      <button
                        key={fund}
                        type="button"
                        onClick={() => setSelectedFund(fund)}
                        className={`px-3.5 py-2.5 rounded-lg text-xs font-semibold border text-left transition-colors cursor-pointer ${
                          selectedFund === fund
                            ? "bg-navy text-ivory border-gold"
                            : "bg-ivory-soft text-navy border-navy/15 hover:border-gold"
                        }`}
                      >
                        {fund}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Amount Selection */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-2">
                    2. Choose Contribution Amount (INR)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-3">
                    {PRESET_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => handlePresetSelect(amt)}
                        className={`py-2.5 px-3 rounded-lg text-sm font-bold border transition-colors cursor-pointer ${
                          amountInr === amt
                            ? "bg-gold text-navy border-gold-deep"
                            : "bg-ivory-soft text-navy border-navy/15 hover:border-gold"
                        }`}
                      >
                        {formatInr(amt)}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-navy/70">
                      ₹
                    </span>
                    <input
                      type="number"
                      min={100}
                      step={50}
                      value={customAmount}
                      onChange={(e) => handleCustomAmountChange(e.target.value)}
                      placeholder="Enter custom amount (min ₹100)"
                      className="w-full pl-8 pr-4 py-2.5 rounded-lg bg-ivory-soft border border-navy/20 text-sm font-semibold text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                {/* Payment Mode */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-2">
                    3. Select Payment Mode
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {PAYMENT_MODES.map(({ mode, label, hint }) => {
                      const Icon = mode === "UPI" ? Smartphone : mode === "Card / Razorpay" ? CreditCard : Building;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setPaymentMode(mode)}
                          className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                            paymentMode === mode
                              ? "bg-navy text-ivory border-gold"
                              : "bg-ivory-soft text-navy border-navy/15 hover:border-gold"
                          }`}
                        >
                          <div className="flex items-center gap-2 text-xs font-bold">
                            <Icon className={`w-4 h-4 ${paymentMode === mode ? "text-gold" : "text-gold-deep"}`} />
                            <span>{label}</span>
                          </div>
                          <p
                            className={`text-[10px] mt-1 leading-snug ${
                              paymentMode === mode ? "text-ivory/75" : "text-navy/65"
                            }`}
                          >
                            {hint}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Donor Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-navy mb-1">Donor Name</label>
                    <input
                      type="text"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      disabled={isAnonymous}
                      placeholder={isAnonymous ? "Anonymous Well-Wisher" : "Enter full name"}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-navy mb-1">Purpose / Dedication Note</label>
                    <input
                      type="text"
                      value={purposeNote}
                      onChange={(e) => setPurposeNote(e.target.value)}
                      placeholder="e.g., Merit Scholarship Corpus"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-ivory-soft border border-navy/20 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs font-medium text-navy/85 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="w-4 h-4 accent-navy cursor-pointer"
                  />
                  <span>Contribute anonymously (display as &ldquo;Anonymous Well-Wisher&rdquo; on public ledger)</span>
                </label>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full btn-gold py-3.5 px-6 rounded-lg text-sm inline-flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
                >
                  <Landmark className="w-4 h-4" />
                  {isSubmitting
                    ? "Processing Official Receipt..."
                    : `Complete ${formatInr(Math.max(100, Number(customAmount) || 0))} Contribution via ${paymentMode}`}
                </button>
              </form>
            </div>

            {/* Official Printable Digital Donation Receipt */}
            <div className="lg:col-span-5">
              {activeReceipt ? (
                <div className="rounded-2xl bg-ivory text-navy border-2 border-gold shadow-xl overflow-hidden">
                  <div className="bg-navy text-ivory px-6 py-5 border-b-2 border-gold flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold">
                        Official Digital Receipt
                      </span>
                      <h3 className="font-editorial text-xl font-bold mt-0.5">ECA Meena Association</h3>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full badge-gold-on-navy text-[10px] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-gold" />
                      Verified
                    </span>
                  </div>

                  <div className="p-6 space-y-5">
                    <div className="flex items-start justify-between gap-4 border-b border-navy/12 pb-4">
                      <div className="space-y-1">
                        <p className="text-[11px] uppercase tracking-wider text-navy/60 font-bold">Receipt Number</p>
                        <p className="font-mono text-base font-bold text-navy">{activeReceipt.receiptNo}</p>
                        <p className="text-xs text-navy/70">Date: {activeReceipt.date}</p>
                      </div>
                      <QrCodeMatrix value={activeReceipt.receiptNo} size={100} />
                    </div>

                    <div className="space-y-2.5 text-sm">
                      <div className="flex justify-between gap-4">
                        <span className="text-navy/65">Donor</span>
                        <span className="font-bold text-navy text-right">
                          {activeReceipt.isAnonymous ? "Anonymous Well-Wisher" : activeReceipt.donorName}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-navy/65">Allocated Fund</span>
                        <span className="font-semibold text-navy text-right">{activeReceipt.fund}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-navy/65">Payment Mode</span>
                        <span className="font-semibold text-navy text-right">{activeReceipt.paymentMode}</span>
                      </div>
                      <div className="flex justify-between gap-4 pt-2 border-t border-navy/10">
                        <span className="font-bold text-navy">Amount Contributed</span>
                        <span className="font-editorial text-2xl font-bold text-gold-deep">
                          {formatInr(activeReceipt.amountInr)}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl bg-ivory-soft border border-navy/12 p-3.5 text-xs text-navy/80">
                      <span className="font-bold text-navy block mb-0.5">Purpose Note</span>
                      {activeReceipt.purposeNote}
                    </div>

                    <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="btn-navy px-4 py-2 rounded-md text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-gold" />
                        Print Official Receipt
                      </button>
                      <Link
                        href={`/verify/${encodeURIComponent(activeReceipt.receiptNo)}`}
                        className="text-xs font-bold text-navy hover:text-gold-deep inline-flex items-center gap-1 underline underline-offset-4"
                      >
                        Verify Receipt <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="no-print card-navy rounded-2xl p-7 space-y-4">
                  <div className="w-11 h-11 rounded-xl bg-gold/20 border border-gold/50 flex items-center justify-center">
                    <FileCheck2 className="w-6 h-6 text-gold" />
                  </div>
                  <h3 className="font-editorial text-2xl font-bold text-ivory">
                    Instant QR-Verified Receipt
                  </h3>
                  <p className="text-sm text-ivory/80 leading-relaxed">
                    Submit your contribution on the left to immediately generate an official, printable digital receipt
                    with a unique QR verification code, or select any verified record in the ledger below to preview its
                    receipt.
                  </p>
                  <div className="pt-2 border-t border-ivory/15 text-xs text-ivory/75 space-y-1.5">
                    <p>• Direct allocation to the selected Scholarship or Welfare Fund</p>
                    <p>• Optional anonymous listing on the public transparency ledger</p>
                    <p>• Publicly auditable receipt IDs via Treasurer &amp; Auditor Desk</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Recent Verified Contributions Ledger */}
      <section className="no-print py-14 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              Public Contribution Ledger
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
              Recent Verified Contributions
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full badge-gold text-xs font-semibold">
            {db.donations.length} Verified Entries
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-navy/15 bg-ivory">
          <table className="w-full text-left text-sm">
            <thead className="bg-navy text-ivory text-xs uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Receipt No.</th>
                <th className="px-5 py-3.5">Donor</th>
                <th className="px-5 py-3.5">Fund</th>
                <th className="px-5 py-3.5">Mode</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {db.donations.map((don) => (
                <tr key={don.id} className="hover:bg-ivory-soft transition-colors">
                  <td className="px-5 py-3.5 font-mono text-xs font-bold text-navy whitespace-nowrap">
                    {don.receiptNo}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-navy">
                    {don.isAnonymous ? "Anonymous Well-Wisher" : don.donorName}
                    <span className="block text-[11px] font-normal text-navy/65">{don.purposeNote}</span>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span className="px-2.5 py-0.5 rounded-full badge-gold text-[11px] font-semibold">
                      {don.fund}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-navy/80 whitespace-nowrap">{don.paymentMode}</td>
                  <td className="px-5 py-3.5 text-xs text-navy/75 whitespace-nowrap">{don.date}</td>
                  <td className="px-5 py-3.5 text-right font-bold text-navy whitespace-nowrap">
                    {formatInr(don.amountInr)}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveReceipt(don)}
                        className="text-xs font-semibold text-navy hover:text-gold-deep underline underline-offset-4 cursor-pointer"
                      >
                        View Receipt
                      </button>
                      <Link
                        href={`/verify/${encodeURIComponent(don.receiptNo)}`}
                        className="text-xs font-semibold text-gold-deep hover:underline underline-offset-4"
                      >
                        Verify
                      </Link>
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
