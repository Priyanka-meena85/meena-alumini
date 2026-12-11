"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Droplet,
  HeartHandshake,
  Lock,
  PhoneCall,
  Share2,
  ShieldCheck,
  Siren,
  XCircle,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { BloodRequest } from "@/lib/types";

type BloodGroupOption = BloodRequest["bloodGroup"];
type UrgencyOption = BloodRequest["urgency"];

const BLOOD_GROUP_OPTIONS: BloodGroupOption[] = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

const URGENCY_OPTIONS: UrgencyOption[] = ["Standard", "Urgent", "Critical"];

function urgencyBadgeClasses(urgency: UrgencyOption): string {
  switch (urgency) {
    case "Critical":
      return "bg-rose-600 text-white border-rose-700";
    case "Urgent":
      return "bg-amber-500 text-navy border-amber-600";
    default:
      return "bg-navy text-ivory border-navy/70";
  }
}

function shareOnWhatsApp(req: BloodRequest) {
  const text = `🩸 URGENT: ${req.bloodGroup} blood needed for ${req.patientName} at ${req.hospital}, ${req.city}. ${req.unitsNeeded} unit(s) required. Contact: ${req.contactPhone}. Via GT ECA Meena Association.`;
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
}

export default function BloodRequestBoard() {
  const { db, session, mutatePlatform, notify } = usePlatform();

  const [patientName, setPatientName] = useState<string>("");
  const [bloodGroup, setBloodGroup] = useState<BloodGroupOption>("O+");
  const [unitsNeeded, setUnitsNeeded] = useState<string>("1");
  const [city, setCity] = useState<string>("");
  const [hospital, setHospital] = useState<string>("");
  const [urgency, setUrgency] = useState<UrgencyOption>("Urgent");
  const [contactPhone, setContactPhone] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const sortedRequests = useMemo(() => {
    const requests = [...db.bloodRequests];
    requests.sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === "Open" ? -1 : 1;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return requests;
  }, [db.bloodRequests]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessNotice(null);

    if (session?.kind !== "member") {
      setFormError("Please sign in as a member to post an urgent blood request.");
      return;
    }
    if (patientName.trim().length < 2) {
      setFormError("Please provide the patient's full name.");
      return;
    }
    const units = Number(unitsNeeded);
    if (Number.isNaN(units) || units < 1) {
      setFormError("Units needed must be at least 1.");
      return;
    }
    if (city.trim().length < 2) {
      setFormError("Please provide a city.");
      return;
    }
    if (hospital.trim().length < 2) {
      setFormError("Please provide the hospital / location.");
      return;
    }
    if (contactPhone.trim().length < 8) {
      setFormError("Please provide a valid contact phone number.");
      return;
    }

    setSubmitting(true);
    const res = await mutatePlatform("post_blood_request", {
      requesterId: session.memberId,
      requesterName: session.fullName,
      patientName: patientName.trim(),
      bloodGroup,
      unitsNeeded: units,
      city: city.trim(),
      hospital: hospital.trim(),
      urgency,
      contactPhone: contactPhone.trim(),
    });
    setSubmitting(false);

    if (!res.ok) {
      setFormError(res.error || "Unable to post blood request.");
      return;
    }

    setPatientName("");
    setUnitsNeeded("1");
    setCity("");
    setHospital("");
    setContactPhone("");
    setSuccessNotice("Urgent blood request posted. Matching donors have been notified.");
    notify("Urgent blood request posted to the board.");
  };

  const handleRespond = async (bloodRequestId: string) => {
    setRespondingId(bloodRequestId);
    const res = await mutatePlatform("respond_blood_request", { bloodRequestId });
    setRespondingId(null);
    if (!res.ok) {
      notify(res.error || "Could not record your response.");
      return;
    }
    notify("Thank you — the requester has been notified that you can donate.");
  };

  const handleResolve = async (bloodRequestId: string) => {
    setResolvingId(bloodRequestId);
    const res = await mutatePlatform("resolve_blood_request", { bloodRequestId });
    setResolvingId(null);
    if (!res.ok) {
      notify(res.error || "Could not mark this request fulfilled.");
      return;
    }
    notify("Blood request marked fulfilled. Thank you to everyone who responded.");
  };

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl bg-navy text-ivory border border-rose-500/60 flex items-start gap-3">
        <Siren className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        <p className="text-sm text-ivory/90">
          <strong className="text-ivory">Post or answer an urgent blood request</strong> — alumni
          across the network can respond in minutes. Matching donors are notified automatically
          the moment a request goes live.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Post Form / Sign-in prompt */}
        <div className="lg:col-span-5 rounded-2xl card-ivory-elevated p-6 space-y-4">
          <div className="border-b border-navy/15 pb-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              <Droplet className="w-4 h-4" />
              <span>Raise an Urgent Request</span>
            </div>
            <h3 className="font-editorial text-xl font-bold text-navy mt-1">
              Post a Blood Need
            </h3>
          </div>

          {session?.kind !== "member" ? (
            <div className="p-4 rounded-xl bg-ivory-soft border border-navy/15 text-sm text-navy/80 space-y-3">
              <p>
                You&apos;re viewing the board anonymously. Sign in as a member to post an urgent
                request or respond as a donor.
              </p>
              <Link
                href="/portal/member"
                className="btn-navy inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs"
              >
                <Lock className="w-3.5 h-3.5" />
                Sign in to post or respond
              </Link>
            </div>
          ) : (
            <>
              {successNotice && (
                <div className="p-3.5 rounded-xl bg-navy text-ivory border border-gold text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-gold shrink-0" />
                  <span>{successNotice}</span>
                </div>
              )}
              {formError && (
                <div className="p-3 rounded-xl bg-navy text-ivory border border-gold text-xs flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-gold shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="blood-req-patient"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                  >
                    Patient Name
                  </label>
                  <input
                    id="blood-req-patient"
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Suresh Meena"
                    className="w-full px-3.5 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="blood-req-group"
                      className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                    >
                      Blood Group
                    </label>
                    <select
                      id="blood-req-group"
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value as BloodGroupOption)}
                      className="w-full px-3 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm font-semibold focus:outline-none focus:border-gold"
                    >
                      {BLOOD_GROUP_OPTIONS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="blood-req-units"
                      className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                    >
                      Units Needed
                    </label>
                    <input
                      id="blood-req-units"
                      type="number"
                      min={1}
                      step={1}
                      required
                      value={unitsNeeded}
                      onChange={(e) => setUnitsNeeded(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm font-semibold focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="blood-req-city"
                      className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                    >
                      City
                    </label>
                    <input
                      id="blood-req-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Ajmer"
                      className="w-full px-3.5 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="blood-req-hospital"
                      className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                    >
                      Hospital / Location
                    </label>
                    <input
                      id="blood-req-hospital"
                      type="text"
                      required
                      value={hospital}
                      onChange={(e) => setHospital(e.target.value)}
                      placeholder="e.g. JLN Hospital"
                      className="w-full px-3.5 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1.5">
                    Urgency
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {URGENCY_OPTIONS.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUrgency(u)}
                        className={`py-2.5 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          urgency === u
                            ? "bg-navy text-gold border-gold"
                            : "bg-ivory text-navy border-navy/20 hover:border-navy/45"
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="blood-req-phone"
                    className="block text-xs font-bold uppercase tracking-wider text-navy/80 mb-1"
                  >
                    Contact Phone
                  </label>
                  <input
                    id="blood-req-phone"
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 98290 00000"
                    className="w-full px-3.5 py-2 rounded-lg bg-ivory border border-navy/25 text-navy text-sm focus:outline-none focus:border-gold"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-gold w-full py-2.5 rounded-lg text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <Siren className="w-4 h-4" />
                  {submitting ? "Posting Request..." : "Post Urgent Blood Request"}
                </button>
              </form>
            </>
          )}
        </div>

        {/* Live Board */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl card-ivory p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-deep">
              <HeartHandshake className="w-4 h-4" />
              <span>Live Requests</span>
            </div>

            <div className="space-y-4 max-h-[640px] overflow-y-auto pr-1">
              {sortedRequests.length === 0 ? (
                <div className="p-6 rounded-xl bg-ivory-soft border border-navy/15 text-center text-sm text-navy/75">
                  No urgent blood requests at the moment.
                </div>
              ) : (
                sortedRequests.map((req) => {
                  const alreadyResponded =
                    session?.kind === "member" &&
                    req.responses.some((r) => r.donorId === session.memberId);
                  const canRespond = session?.kind === "member" && req.status === "Open";
                  const canResolve =
                    req.status === "Open" &&
                    ((session?.kind === "member" && session.memberId === req.requesterId) ||
                      session?.kind === "admin");

                  return (
                    <div
                      key={req.id}
                      className={`p-4 rounded-xl border space-y-3 ${
                        req.status === "Open"
                          ? "bg-ivory-soft border-navy/15"
                          : "bg-ivory-soft/60 border-navy/10 opacity-80"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-lg bg-navy text-gold font-bold text-sm border border-gold/50 shrink-0">
                            {req.bloodGroup}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${urgencyBadgeClasses(
                              req.urgency
                            )}`}
                          >
                            {req.urgency}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                              req.status === "Open"
                                ? "bg-emerald-600 text-white"
                                : "bg-navy/20 text-navy"
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>
                        <span className="text-[11px] text-navy/60">
                          {new Date(req.createdAt).toLocaleString("en-IN")}
                        </span>
                      </div>

                      <div>
                        <p className="text-sm font-bold text-navy">{req.patientName}</p>
                        <p className="text-xs text-navy/75">
                          {req.hospital}, {req.city} · {req.unitsNeeded} unit(s) needed
                        </p>
                        <p className="text-[11px] text-navy/60 mt-0.5">
                          Posted by {req.requesterName}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-lg bg-ivory border border-navy/10 text-[11px] text-navy/75 flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <PhoneCall className="w-3.5 h-3.5 text-gold-deep" />
                          {req.contactPhone}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-navy">
                          <ShieldCheck className="w-3.5 h-3.5 text-gold-deep" />
                          {req.responses.length} response{req.responses.length === 1 ? "" : "s"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {canRespond &&
                          (alreadyResponded ? (
                            <span className="flex-1 min-w-[140px] py-2 rounded-lg text-xs font-semibold text-center bg-navy/10 text-navy/60 border border-navy/15">
                              Response Sent ✓
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleRespond(req.id)}
                              disabled={respondingId === req.id}
                              className="flex-1 min-w-[140px] btn-navy py-2 rounded-lg text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                            >
                              <HeartHandshake className="w-3.5 h-3.5 text-gold" />
                              {respondingId === req.id ? "Sending..." : "I Can Donate"}
                            </button>
                          ))}

                        {canResolve && (
                          <button
                            type="button"
                            onClick={() => handleResolve(req.id)}
                            disabled={resolvingId === req.id}
                            className="flex-1 min-w-[140px] btn-outline-navy py-2 rounded-lg text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-gold-deep" />
                            {resolvingId === req.id ? "Updating..." : "Mark Fulfilled"}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => shareOnWhatsApp(req)}
                          className="flex-1 min-w-[140px] btn-outline-navy py-2 rounded-lg text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5 text-gold-deep" />
                          Share on WhatsApp
                        </button>
                      </div>

                      {req.urgency === "Critical" && req.status === "Open" && (
                        <div className="flex items-center gap-1.5 text-[11px] text-rose-700 font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Critical case — please respond or share immediately.
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
