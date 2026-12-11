import { AuthSession } from "./auth";
import { BloodRequest, Member, PlatformDatabase } from "./types";

function stripPasswordHash(m: Member): Member {
  if (!("passwordHash" in m) || m.passwordHash === undefined) return m;
  const clone = { ...m };
  delete clone.passwordHash;
  return clone;
}

function maskPublicMember(m: Member): Member {
  const clean = stripPasswordHash(m);
  return {
    ...clean,
    // Contact details stay hidden from every other viewer unless the member has
    // explicitly opted their phone/email into "public" visibility; otherwise
    // other members can only reach them via the in-app "Request Contact" flow.
    email: m.emailVisibility === "public" ? clean.email : "masked@ecameena.org",
    phone: m.phoneVisibility === "public" ? clean.phone : "Verified",
    dateOfBirth: undefined,
    academicPercentage: undefined,
    familyIncomeInr: undefined,
    rejectionReason: undefined,
    history: [],
  };
}

function maskBloodRequestContact(b: BloodRequest, canSeeContact: boolean): BloodRequest {
  if (canSeeContact) return b;
  return { ...b, contactPhone: "Sign in to the Member Portal to view the contact number" };
}

/**
 * Redacts private personal contact details, confidential welfare summaries,
 * internal complaints, and admin audit logs unless the caller holds an
 * authorized signed session. Always strips password hashes.
 */
export function sanitizeDatabaseForViewer(
  db: PlatformDatabase,
  session: AuthSession | null
): PlatformDatabase {
  if (session?.kind === "admin") {
    return {
      ...db,
      members: db.members.map(stripPasswordHash),
    };
  }

  const memberId = session?.kind === "member" ? session.memberId : null;
  const bloodRequests = db.bloodRequests.map((b) => maskBloodRequestContact(b, Boolean(memberId)));

  const members = db.members
    .filter((m) => (memberId && m.id === memberId) || (m.status === "Approved" && m.privacyPublicDirectory))
    .map((m) => (memberId && m.id === memberId ? stripPasswordHash(m) : maskPublicMember(m)));

  const scholarshipApplications = db.scholarshipApplications
    .filter((s) => (memberId ? s.memberId === memberId : false))
    .map((s) => s);

  const welfareRequests = db.welfareRequests
    .filter((w) => (memberId ? w.memberId === memberId : false))
    .map((w) => w);

  const mentorshipBookings = db.mentorshipBookings.filter((b) =>
    session?.kind === "member" ? b.studentName.toLowerCase() === session.fullName.toLowerCase() : false
  );

  const eventRegistrations = db.eventRegistrations.filter((e) =>
    memberId ? e.memberId === memberId : false
  );

  const donations = db.donations.map((d) =>
    d.isAnonymous ? { ...d, donorName: "Anonymous Well-Wisher" } : d
  );

  const notifications = memberId
    ? db.notifications.filter((n) => n.recipientTarget === memberId)
    : [];

  const complaints = memberId
    ? db.complaints.filter((c) => c.memberId === memberId)
    : [];

  return {
    ...db,
    members,
    scholarshipApplications,
    welfareRequests,
    mentorshipBookings,
    eventRegistrations,
    donations,
    bloodRequests,
    expenses: db.expenses,
    notifications,
    complaints,
    auditLogs: [],
  };
}

export type PublicVerificationMatch =
  | {
      kind: "member";
      code: string;
      statusLabel: string;
      isVerified: boolean;
      holderName: string;
      subtitle: string;
      categoryLabel: string;
      issueDate: string;
      chapterLocation: string;
      metaRows: { label: string; value: string }[];
    }
  | {
      kind: "scholarship";
      code: string;
      statusLabel: string;
      isVerified: boolean;
      holderName: string;
      subtitle: string;
      categoryLabel: string;
      issueDate: string;
      metaRows: { label: string; value: string }[];
    }
  | {
      kind: "event";
      code: string;
      statusLabel: string;
      isVerified: boolean;
      holderName: string;
      subtitle: string;
      categoryLabel: string;
      issueDate: string;
      metaRows: { label: string; value: string }[];
    }
  | {
      kind: "donation";
      code: string;
      statusLabel: string;
      isVerified: boolean;
      holderName: string;
      subtitle: string;
      categoryLabel: string;
      issueDate: string;
      metaRows: { label: string; value: string }[];
    };

export function findPublicVerificationMatch(
  db: PlatformDatabase,
  rawCode: string
): PublicVerificationMatch | null {
  const query = rawCode.trim().toLowerCase();
  if (!query) return null;

  const member = db.members.find((m) => m.id.toLowerCase() === query);
  if (member) {
    const verified = member.status === "Approved";
    return {
      kind: "member",
      code: member.id,
      statusLabel: verified ? `Verified ${member.status} Member` : `Registry Status: ${member.status}`,
      isVerified: verified,
      holderName: member.fullName,
      subtitle: `${member.designation} · ${member.organization}`,
      categoryLabel: member.category,
      issueDate: member.joinedDate,
      chapterLocation: `${member.city}, ${member.state}`,
      metaRows: [
        { label: "Membership ID", value: member.id },
        { label: "Category", value: member.category },
        { label: "Batch & Department", value: `${member.batchYear} · ${member.department}` },
        { label: "Chapter City / State", value: `${member.city}, ${member.state}` },
        { label: "Profession Group", value: member.professionGroup },
        { label: "Enrolled Since", value: member.joinedDate },
      ],
    };
  }

  const sch = db.scholarshipApplications.find((s) => s.receiptCode.toLowerCase() === query);
  if (sch) {
    const verified = sch.status !== "Rejected";
    return {
      kind: "scholarship",
      code: sch.receiptCode,
      statusLabel: `Official Scholarship Record · ${sch.status}`,
      isVerified: verified,
      holderName: sch.studentName,
      subtitle: sch.scholarshipTitle,
      categoryLabel: "Scholarship Certificate / Receipt",
      issueDate: sch.submittedAt,
      metaRows: [
        { label: "Receipt Code", value: sch.receiptCode },
        { label: "Application Reference", value: sch.id },
        { label: "Program", value: sch.scholarshipTitle },
        { label: "Batch / Year", value: sch.batchOrYear },
        { label: "Verification Stage", value: sch.status },
        { label: "Issued / Filed Date", value: sch.submittedAt },
      ],
    };
  }

  const evPass = db.eventRegistrations.find((e) => e.passCode.toLowerCase() === query);
  if (evPass) {
    const eventInfo = db.events.find((e) => e.id === evPass.eventId);
    return {
      kind: "event",
      code: evPass.passCode,
      statusLabel: evPass.checkedIn ? "Verified Event Pass · Checked In" : "Verified Active Event Pass",
      isVerified: true,
      holderName: evPass.attendeeName,
      subtitle: evPass.eventTitle,
      categoryLabel: eventInfo?.category ?? "Association Event Pass",
      issueDate: evPass.registeredAt,
      metaRows: [
        { label: "Pass Code", value: evPass.passCode },
        { label: "Event", value: evPass.eventTitle },
        { label: "Member Reference", value: evPass.memberId },
        { label: "Event Schedule", value: eventInfo ? `${eventInfo.date} · ${eventInfo.time}` : "Scheduled" },
        { label: "Venue / Mode", value: eventInfo ? `${eventInfo.venue} (${eventInfo.mode})` : "ECA Campus" },
        { label: "Issued Date", value: evPass.registeredAt },
      ],
    };
  }

  const donation = db.donations.find(
    (d) => d.receiptNo.toLowerCase() === query || d.id.toLowerCase() === query
  );
  if (donation) {
    return {
      kind: "donation",
      code: donation.receiptNo,
      statusLabel: "Verified Audited Contribution Receipt",
      isVerified: true,
      holderName: donation.isAnonymous ? "Anonymous Well-Wisher" : donation.donorName,
      subtitle: `${donation.fund} — ₹${donation.amountInr.toLocaleString("en-IN")}`,
      categoryLabel: "Official Contribution Receipt",
      issueDate: donation.date,
      metaRows: [
        { label: "Receipt Number", value: donation.receiptNo },
        { label: "Ledger Record ID", value: donation.id },
        { label: "Designated Fund", value: donation.fund },
        { label: "Contribution Amount", value: `₹${donation.amountInr.toLocaleString("en-IN")}` },
        { label: "Payment Mode", value: donation.paymentMode },
        { label: "Receipt Date", value: donation.date },
      ],
    };
  }

  return null;
}
