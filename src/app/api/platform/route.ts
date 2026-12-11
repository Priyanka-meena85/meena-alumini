import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  attachSessionCookie,
  AuthSession,
  getSessionFromRequest,
  hashPasswordScrypt,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeDatabaseForViewer } from "@/lib/sanitize";
import {
  getStrictCorsHeaders,
  isSafeExternalUrl,
  sanitizePayloadStrings,
  verifySameOrigin,
} from "@/lib/security";
import {
  appendAuditLog,
  getStorageMode,
  hydrateDatabase,
  nowIstString,
  pushNotification,
  readDatabase,
  writeDatabase,
} from "@/lib/store";
import { AdminRole, ApprovalStatus, GranularPermission, Member, PlatformDatabase } from "@/lib/types";
import { hasGranularPermission, hasPermission } from "@/lib/rbac";
import { computeProfileCompletion } from "@/lib/seed-data";
import { sendTransactionalEmail } from "@/lib/mailer";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function storageHeaders(req?: NextRequest, db?: PlatformDatabase): Record<string, string> {
  return {
    "Cache-Control": "no-store, max-age=0",
    "X-Robots-Tag": "noindex",
    "X-Platform-Storage": getStorageMode(),
    ...(db ? { "X-DB-Version": String(db.dbVersion ?? 1), "X-Member-Count": String(db.members.length) } : {}),
    ...(req ? getStrictCorsHeaders(req) : {}),
  };
}

async function commitDb(
  db: PlatformDatabase,
  session: AuthSession | null,
  extra: Record<string, unknown> = {},
  req?: NextRequest
) {
  await writeDatabase(db);
  const sanitized = sanitizeDatabaseForViewer(db, session);
  return NextResponse.json(
    { ok: true, ...extra, db: sanitized },
    { headers: storageHeaders(req, db) }
  );
}

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  const db = await readDatabase();
  const sanitized = sanitizeDatabaseForViewer(db, session);

  const view = req.nextUrl.searchParams.get("view");
  if (view === "directory") {
    const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || "1") || 1);
    const limit = Math.min(100, Math.max(1, Number(req.nextUrl.searchParams.get("limit") || "24") || 24));
    const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
    const batch = (req.nextUrl.searchParams.get("batch") || "All").trim();

    const filtered = sanitized.members.filter((m) => {
      if (batch !== "All" && m.batchYear !== batch && m.passingYear !== batch && m.admissionYear !== batch) {
        return false;
      }
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q) ||
        m.city.toLowerCase().includes(q) ||
        (m.address || "").toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q)
      );
    });
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const items = filtered.slice((safePage - 1) * limit, safePage * limit);

    return NextResponse.json(
      {
        items,
        page: safePage,
        limit,
        total,
        totalPages,
        dbVersion: db.dbVersion ?? 1,
      },
      { headers: storageHeaders(req, db) }
    );
  }

  return NextResponse.json(sanitized, { headers: storageHeaders(req, db) });
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

function nextMemberId(db: PlatformDatabase): string {
  const maxNum = db.members.reduce((max, m) => {
    const match = m.id.match(/(\d+)$/);
    const val = match ? parseInt(match[1], 10) : 100;
    return Math.max(max, val);
  }, 120);
  return `ECAM-2026-${String(maxNum + 1).padStart(4, "0")}`;
}

const memberInputShape = z.object({
  fullName: z.string().min(2),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  email: z.string().email().or(z.literal("")).default(""),
  phone: z.string().min(8).or(z.literal("")).default(""),
  password: z.string().min(6).max(120).optional(),
  firebaseUid: z.string().optional(),
  assignedAdminRole: z.string().optional(),
  mobileVerified: z.boolean().default(true),
  emailVerified: z.boolean().default(false),
  college: z.string().default("GT ECA Meena Educational & Welfare Association"),
  admissionYear: z.string().default("2020"),
  passingYear: z.string().optional(),
  batchYear: z.string().min(2),
  department: z.string().min(2),
  degree: z.string().default("B.Tech"),
  qualification: z.string().min(2),
  academicPercentage: z.number().min(0).max(100).optional(),
  familyIncomeInr: z.number().min(0).optional(),
  occupation: z.string().default("Member"),
  organization: z.string().default("GT ECA Meena Association"),
  designation: z.string().default("Member"),
  professionGroup: z.enum([
    "Engineer",
    "Government Officer",
    "Entrepreneur",
    "Teacher / Professor",
    "Doctor",
    "Corporate Professional",
    "Student",
  ]),
  category: z.enum(["Life Member", "Alumni Member", "Student Member", "Patron Member", "Honorary Fellow"]),
  address: z.string().optional(),
  city: z.string().default("Ajmer"),
  state: z.string().default("Rajasthan"),
  linkedinUrl: z.string().optional(),
  avatarDataUrl: z.string().max(220000).optional(),
  skills: z.array(z.string()).default([]),
  isMentor: z.boolean().default(false),
  isBloodDonor: z.boolean().default(false),
  bloodGroup: z.string().optional(),
  privacyPublicDirectory: z.boolean().default(true),
  phoneVisibility: z.enum(["public", "on_request"]).default("on_request"),
  emailVisibility: z.enum(["public", "on_request"]).default("on_request"),
  bio: z.string().default(""),
});

const registerMemberSchema = z.object({
  action: z.literal("register_member"),
  payload: memberInputShape,
});

const adminAddMemberSchema = z.object({
  action: z.literal("admin_add_member"),
  payload: memberInputShape.extend({
    actorName: z.string().min(2),
    actorRole: z.string().min(2),
    status: z.enum(["Pending", "Approved"]).default("Approved"),
  }),
});

const adminEditMemberSchema = z.object({
  action: z.literal("admin_edit_member"),
  payload: z.object({
    actorName: z.string().min(2),
    actorRole: z.string().min(2),
    id: z.string(),
    updates: memberInputShape.partial(),
  }),
});

const memberUpdateSelfSchema = z.object({
  action: z.literal("member_update_self"),
  payload: z.object({
    id: z.string(),
    updates: memberInputShape.partial(),
  }),
});

const adminMemberLifecycleSchema = z.object({
  action: z.literal("admin_member_lifecycle"),
  payload: z.object({
    actorName: z.string().min(2),
    actorRole: z.string().min(2),
    id: z.string(),
    operation: z.enum(["approve", "reject", "suspend", "block", "deactivate", "restore", "delete"]),
    reason: z.string().optional(),
  }),
});

const adminBulkImportSchema = z.object({
  action: z.literal("admin_bulk_import"),
  payload: z.object({
    actorName: z.string().min(2),
    actorRole: z.string().min(2),
    rows: z.array(
      z.object({
        fullName: z.string().min(2),
        email: z.string().email(),
        phone: z.string().min(8),
        department: z.string().default("CSE"),
        admissionYear: z.string().default("2018"),
        passingYear: z.string().default("2022"),
        city: z.string().default("Jaipur"),
        state: z.string().default("Rajasthan"),
        occupation: z.string().default("Software Engineer"),
        organization: z.string().default("Tech Partner"),
        designation: z.string().default("Engineer"),
      })
    ),
  }),
});

const updateRolePermissionsSchema = z.object({
  action: z.literal("update_role_permissions"),
  payload: z.object({
    actorName: z.string().min(2),
    actorRole: z.string().min(2),
    targetRole: z.string().min(2),
    permissions: z.array(
      z.enum(["view", "add", "edit", "approve", "reject", "delete", "export", "manage_settings"])
    ),
  }),
});

const addExpenseSchema = z.object({
  action: z.literal("add_expense"),
  payload: z.object({
    actorName: z.string().min(2),
    actorRole: z.string().min(2),
    title: z.string().min(3),
    fund: z.enum([
      "Scholarship Fund",
      "Student Emergency Fund",
      "Education Development Fund",
      "General Welfare Fund",
      "Girls Empowerment Fund",
    ]),
    amountInr: z.number().min(100),
    beneficiaryOrVendor: z.string().min(2),
  }),
});

const submitComplaintSchema = z.object({
  action: z.literal("submit_complaint"),
  payload: z.object({
    memberId: z.string().min(2),
    memberName: z.string().min(2),
    subject: z.string().min(3),
    category: z.enum(["Membership", "Scholarship", "Portal Issue", "Governance"]),
    description: z.string().min(8),
  }),
});

const resolveComplaintSchema = z.object({
  action: z.literal("resolve_complaint"),
  payload: z.object({
    actorName: z.string().min(2),
    actorRole: z.string().min(2),
    id: z.string(),
    status: z.enum(["In Review", "Resolved"]),
    resolutionNote: z.string().optional(),
  }),
});

const markNotificationReadSchema = z.object({
  action: z.literal("mark_notification_read"),
  payload: z.object({
    id: z.string(),
  }),
});

const applyScholarshipSchema = z.object({
  action: z.literal("apply_scholarship"),
  payload: z.object({
    scholarshipId: z.string(),
    studentName: z.string().min(2),
    memberId: z.string().min(2),
    batchOrYear: z.string().min(2),
    percentage: z.number().min(0).max(100),
    familyIncomeInr: z.number().min(0),
    statement: z.string().min(10),
    documentsUploaded: z.array(z.string().min(1).max(120)).max(6).optional(),
    documentUrls: z.array(z.string().min(1).max(300)).max(6).optional(),
  }),
});

const submitWelfareSchema = z.object({
  action: z.literal("submit_welfare"),
  payload: z.object({
    studentName: z.string().min(2),
    memberId: z.string().min(2),
    category: z.enum([
      "Examination Fee",
      "Hostel & Accommodation",
      "Laptop Assistance",
      "Books & Material",
      "Emergency Educational",
      "Women Empowerment Support",
      "Medical Emergency",
    ]),
    amountRequestedInr: z.number().min(500),
    urgency: z.enum(["Standard", "Priority", "Urgent"]),
    summary: z.string().min(10),
    privateConfidential: z.boolean().default(true),
  }),
});

const createDonationSchema = z.object({
  action: z.literal("create_donation"),
  payload: z.object({
    donorName: z.string().min(2),
    isAnonymous: z.boolean().default(false),
    fund: z.enum([
      "Scholarship Fund",
      "Student Emergency Fund",
      "Education Development Fund",
      "General Welfare Fund",
      "Girls Empowerment Fund",
    ]),
    amountInr: z.number().min(100),
    paymentMode: z.enum(["UPI", "Bank Transfer", "Card / Razorpay"]),
    purposeNote: z.string().default("Community Education & Welfare Contribution"),
  }),
});

const bookMentorshipSchema = z.object({
  action: z.literal("book_mentorship"),
  payload: z.object({
    mentorId: z.string(),
    studentName: z.string().min(2),
    topic: z.string().min(5),
    preferredSlot: z.string().min(2),
  }),
});

const registerEventSchema = z.object({
  action: z.literal("register_event"),
  payload: z.object({
    eventId: z.string(),
    attendeeName: z.string().min(2),
    memberId: z.string().min(2),
  }),
});

const postOpportunitySchema = z.object({
  action: z.literal("post_opportunity"),
  payload: z.object({
    title: z.string().min(3),
    organization: z.string().min(2),
    type: z.enum(["PSU / Govt", "Private", "Internship", "Referral", "Remote"]),
    location: z.string().min(2),
    experience: z.enum(["Fresher", "1-3 Years", "3+ Years"]),
    postedBy: z.string().min(2),
    referrerMemberId: z.string().optional(),
    deadline: z.string().min(4),
    applySummary: z.string().min(8),
  }),
});

const expressJobInterestSchema = z.object({
  action: z.literal("express_job_interest"),
  payload: z.object({
    jobId: z.string().min(2),
    message: z.string().max(500).default(""),
  }),
});

const postHelpRequestSchema = z.object({
  action: z.literal("post_help_request"),
  payload: z.object({
    authorId: z.string().min(2),
    authorName: z.string().min(2),
    authorBatch: z.string().min(2),
    category: z.enum(["Relocation", "Medical Advice", "Mentorship", "Career Guidance", "General"]),
    title: z.string().min(4).max(140),
    description: z.string().min(10).max(1200),
    city: z.string().min(2).max(60),
  }),
});

const replyHelpRequestSchema = z.object({
  action: z.literal("reply_help_request"),
  payload: z.object({
    helpRequestId: z.string().min(2),
    text: z.string().min(2).max(600),
  }),
});

const resolveHelpRequestSchema = z.object({
  action: z.literal("resolve_help_request"),
  payload: z.object({
    helpRequestId: z.string().min(2),
  }),
});

const postBloodRequestSchema = z.object({
  action: z.literal("post_blood_request"),
  payload: z.object({
    requesterId: z.string().min(2),
    requesterName: z.string().min(2),
    patientName: z.string().min(2).max(100),
    bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
    unitsNeeded: z.number().min(1).max(20),
    city: z.string().min(2).max(60),
    hospital: z.string().min(2).max(140),
    urgency: z.enum(["Standard", "Urgent", "Critical"]),
    contactPhone: z.string().min(8).max(20),
  }),
});

const respondBloodRequestSchema = z.object({
  action: z.literal("respond_blood_request"),
  payload: z.object({
    bloodRequestId: z.string().min(2),
  }),
});

const resolveBloodRequestSchema = z.object({
  action: z.literal("resolve_blood_request"),
  payload: z.object({
    bloodRequestId: z.string().min(2),
  }),
});

const requestContactShareSchema = z.object({
  action: z.literal("request_contact_share"),
  payload: z.object({
    targetMemberId: z.string().min(2),
    field: z.enum(["phone", "email"]),
    reason: z.string().min(4).max(300),
  }),
});

const submitAchievementSchema = z.object({
  action: z.literal("submit_achievement"),
  payload: z.object({
    title: z.string().min(4),
    category: z.enum([
      "Announcement",
      "Student Achievement",
      "Alumni Achievement",
      "Govt Notification",
      "Welfare Report",
    ]),
    author: z.string().min(2),
    summary: z.string().min(10),
  }),
});

const createPitchSchema = z.object({
  action: z.literal("create_pitch"),
  payload: z.object({
    authorId: z.string().min(2),
    authorName: z.string().min(2),
    authorBatch: z.string().min(2),
    authorRole: z.enum(["Student", "Freelancer", "Final-Year Founder", "Alumni"]),
    title: z.string().min(4).max(140),
    category: z.enum(["Product Pitch", "Final-Year Startup", "Freelance Service", "Research / Prototype"]),
    askType: z.enum(["Mentorship", "Seed Grant / Funding", "Hire / Freelance Order", "Beta Testers / Incubation"]),
    fundingGoalInr: z.number().min(0).optional(),
    demoUrl: z.string().optional(),
    summary: z.string().min(15).max(1200),
    tags: z.array(z.string()).default([]),
    selectionCriteria: z
      .object({
        teamReadinessScore: z.number().min(0).max(20),
        communityImpactScore: z.number().min(0).max(25),
        prototypeMvpScore: z.number().min(0).max(25),
        technicalFeasibilityScore: z.number().min(0).max(15),
        sustainabilityAskScore: z.number().min(0).max(15),
      })
      .optional(),
  }),
});

const likePitchSchema = z.object({
  action: z.literal("like_pitch"),
  payload: z.object({
    pitchId: z.string().min(2),
  }),
});

const commentPitchSchema = z.object({
  action: z.literal("comment_pitch"),
  payload: z.object({
    pitchId: z.string().min(2),
    text: z.string().min(2).max(600),
  }),
});

const supportPitchSchema = z.object({
  action: z.literal("support_pitch"),
  payload: z.object({
    pitchId: z.string().min(2),
    actionType: z.enum(["Support & Mentor", "Fund / Sponsor", "Get / Hire Product"]),
    amountInr: z.number().min(0).optional(),
    note: z.string().min(4).max(500),
  }),
});

const adminShortlistPitchSchema = z.object({
  action: z.literal("admin_shortlist_pitch"),
  payload: z.object({
    pitchId: z.string().min(2),
    selectionStatus: z.enum(["Open", "Shortlisted", "Supported", "Acquired / Hired"]),
  }),
});

const votePollSchema = z.object({
  action: z.literal("vote_poll"),
  payload: z.object({
    pollId: z.string().min(2),
    optionId: z.string().min(1),
  }),
});

const adminActionSchema = z.object({
  action: z.literal("admin_update"),
  payload: z.object({
    actorRole: z.string(),
    actorName: z.string().min(2),
    entity: z.enum(["member", "scholarship_app", "welfare", "opportunity", "event"]),
    id: z.string(),
    status: z.string(),
  }),
});

const actionUnion = z.discriminatedUnion("action", [
  registerMemberSchema,
  adminAddMemberSchema,
  adminEditMemberSchema,
  memberUpdateSelfSchema,
  adminMemberLifecycleSchema,
  adminBulkImportSchema,
  updateRolePermissionsSchema,
  addExpenseSchema,
  submitComplaintSchema,
  resolveComplaintSchema,
  markNotificationReadSchema,
  applyScholarshipSchema,
  submitWelfareSchema,
  createDonationSchema,
  bookMentorshipSchema,
  registerEventSchema,
  postOpportunitySchema,
  expressJobInterestSchema,
  postHelpRequestSchema,
  replyHelpRequestSchema,
  resolveHelpRequestSchema,
  postBloodRequestSchema,
  respondBloodRequestSchema,
  resolveBloodRequestSchema,
  requestContactShareSchema,
  submitAchievementSchema,
  createPitchSchema,
  likePitchSchema,
  commentPitchSchema,
  supportPitchSchema,
  adminShortlistPitchSchema,
  votePollSchema,
  adminActionSchema,
]);

export async function POST(req: NextRequest) {
  try {
    const csrf = verifySameOrigin(req);
    if (!csrf.ok) return csrf.res;

    const ip = getClientIp(req);
    const rl = checkRateLimit(`platform:${ip}`, 60, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please retry shortly." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const session = getSessionFromRequest(req);
    const body = await req.json();
    const parsed = actionUnion.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const storageMode = getStorageMode();
    const rawBody = body as { clientDb?: Partial<PlatformDatabase> };
    const db =
      storageMode === "ephemeral" && rawBody.clientDb && typeof rawBody.clientDb === "object"
        ? hydrateDatabase(rawBody.clientDb)
        : await readDatabase();
    const data = sanitizePayloadStrings(parsed.data);

    if ("linkedinUrl" in data.payload && !isSafeExternalUrl(data.payload.linkedinUrl)) {
      return NextResponse.json({ error: "Unsafe or invalid external URL." }, { status: 400 });
    }
    if ("demoUrl" in data.payload && !isSafeExternalUrl(data.payload.demoUrl)) {
      return NextResponse.json({ error: "Unsafe or invalid demo URL." }, { status: 400 });
    }
    if (
      data.action === "admin_edit_member" ||
      data.action === "member_update_self"
    ) {
      if (!isSafeExternalUrl(data.payload.updates.linkedinUrl)) {
        return NextResponse.json({ error: "Unsafe or invalid LinkedIn URL." }, { status: 400 });
      }
    }

    const requireAdmin = (): { ok: true; actorRole: AdminRole; actorName: string } | { ok: false; res: NextResponse } => {
      if (!session || session.kind !== "admin") {
        return {
          ok: false,
          res: NextResponse.json(
            { error: "Admin officer authentication required. Sign in through the Admin ERP gate." },
            { status: 401 }
          ),
        };
      }
      return { ok: true, actorRole: session.role, actorName: session.actorName };
    };

    switch (data.action) {
      case "register_member": {
        const emailLower = data.payload.email.trim().toLowerCase();
        const phoneNorm = normalizePhone(data.payload.phone);
        if (!emailLower && phoneNorm.length < 8) {
          return NextResponse.json(
            { error: "Please provide at least an email address or a valid 10-digit mobile number." },
            { status: 400 }
          );
        }
        const dup = db.members.find(
          (m) =>
            (emailLower && m.email && m.email.toLowerCase() === emailLower) ||
            (phoneNorm.length >= 8 && m.phone && normalizePhone(m.phone) === phoneNorm)
        );
        if (dup) {
          return NextResponse.json(
            { error: `Duplicate detected: Email or Mobile already registered under ${dup.id} (${dup.fullName}).` },
            { status: 409 }
          );
        }
        const passing = data.payload.passingYear || data.payload.batchYear;
        const { password: rawPassword, ...restPayload } = data.payload;
        const newMember: Member = {
          ...restPayload,
          id: nextMemberId(db),
          passingYear: passing,
          batchYear: passing,
          passwordHash: rawPassword ? hashPasswordScrypt(rawPassword) : undefined,
          status: "Approved",
          joinedDate: new Date().toISOString().slice(0, 10),
          profileCompletion: 0,
          history: [
            {
              timestamp: nowIstString(),
              actor: data.payload.fullName,
              action: "Enrolled in GT ECA Meena Association Directory (Active)",
            },
          ],
        };
        newMember.profileCompletion = computeProfileCompletion(newMember);
        db.members.unshift(newMember);
        pushNotification(
          db,
          "Admin",
          "New Alumni / Member Registration",
          `${newMember.fullName} (${newMember.department} · ${newMember.passingYear}) joined as ${newMember.category} and is active in the directory.`,
          "In-App"
        );
        pushNotification(
          db,
          newMember.id,
          "Registration Confirmation",
          `Your profile (${newMember.id}) is now active in the GT ECA Meena Directory. You can edit or update your details anytime.`,
          "Email"
        );
        const memberSession = {
          kind: "member" as const,
          memberId: newMember.id,
          fullName: newMember.fullName,
        };
        const res = await commitDb(
          db,
          session?.kind === "admin" ? session : { ...memberSession, exp: Math.floor(Date.now() / 1000) + 43200 },
          { member: newMember }
        );
        if (session?.kind !== "admin") {
          attachSessionCookie(res, memberSession);
        }
        return res;
      }

      case "admin_add_member": {
        const auth = requireAdmin();
        if (!auth.ok) return auth.res;
        const { actorName, actorRole } = auth;
        if (!hasGranularPermission(db.rolePermissions, actorRole, "add")) {
          return NextResponse.json({ error: `Role '${actorRole}' lacks 'Add' permission.` }, { status: 403 });
        }
        const emailLower = data.payload.email.trim().toLowerCase();
        const phoneNorm = normalizePhone(data.payload.phone);
        const dup = db.members.find(
          (m) => m.email.toLowerCase() === emailLower || normalizePhone(m.phone) === phoneNorm
        );
        if (dup) {
          return NextResponse.json(
            { error: `Duplicate email or mobile already exists (${dup.id}).` },
            { status: 409 }
          );
        }
        const { actorName: _ignoredName, actorRole: _ignoredRole, status, ...rest } = data.payload;
        void _ignoredName;
        void _ignoredRole;
        const passing = rest.passingYear || rest.batchYear;
        const newMember: Member = {
          ...rest,
          id: nextMemberId(db),
          passingYear: passing,
          batchYear: passing,
          status,
          joinedDate: new Date().toISOString().slice(0, 10),
          profileCompletion: 0,
          history: [
            {
              timestamp: nowIstString(),
              actor: `${actorName} (${actorRole})`,
              action: `Manually enrolled member (${status})`,
            },
          ],
        };
        newMember.profileCompletion = computeProfileCompletion(newMember);
        db.members.unshift(newMember);
        appendAuditLog(db, actorName, actorRole, `Manually added member (${status})`, `${newMember.id} · ${newMember.fullName}`);
        return commitDb(db, session, { member: newMember });
      }

      case "admin_edit_member": {
        const auth = requireAdmin();
        if (!auth.ok) return auth.res;
        const { actorName, actorRole } = auth;
        if (!hasGranularPermission(db.rolePermissions, actorRole, "edit")) {
          return NextResponse.json({ error: `Role '${actorRole}' lacks 'Edit' permission.` }, { status: 403 });
        }
        const member = db.members.find((m) => m.id === data.payload.id);
        if (!member) {
          return NextResponse.json({ error: "Member not found" }, { status: 404 });
        }
        Object.assign(member, data.payload.updates);
        if (data.payload.updates.passingYear) {
          member.batchYear = data.payload.updates.passingYear;
        }
        member.profileCompletion = computeProfileCompletion(member);
        member.history.unshift({
          timestamp: nowIstString(),
          actor: `${actorName} (${actorRole})`,
          action: "Edited member profile fields",
        });
        appendAuditLog(db, actorName, actorRole, "Edited member profile", member.id);
        return commitDb(db, session, { member });
      }

      case "member_update_self": {
        if (!session) {
          return NextResponse.json({ error: "Please sign in with OTP to edit your profile." }, { status: 401 });
        }
        if (session.kind === "member" && session.memberId !== data.payload.id) {
          return NextResponse.json({ error: "You can only update your own member profile." }, { status: 403 });
        }
        const member = db.members.find((m) => m.id === data.payload.id);
        if (!member) {
          return NextResponse.json({ error: "Member not found" }, { status: 404 });
        }
        Object.assign(member, data.payload.updates);
        if (data.payload.updates.passingYear) {
          member.batchYear = data.payload.updates.passingYear;
        }
        member.profileCompletion = computeProfileCompletion(member);
        member.history.unshift({
          timestamp: nowIstString(),
          actor: member.fullName,
          action: "Updated self-service profile details",
        });
        return commitDb(db, session, { member });
      }

      case "admin_member_lifecycle": {
        const auth = requireAdmin();
        if (!auth.ok) return auth.res;
        const { actorName, actorRole } = auth;
        const { id, operation, reason } = data.payload;
        const requiredPerm: GranularPermission =
          operation === "approve" || operation === "restore"
            ? "approve"
            : operation === "reject"
            ? "reject"
            : operation === "delete"
            ? "delete"
            : "edit";

        if (!hasGranularPermission(db.rolePermissions, actorRole, requiredPerm)) {
          return NextResponse.json(
            { error: `Role '${actorRole}' lacks '${requiredPerm}' permission.` },
            { status: 403 }
          );
        }

        const idx = db.members.findIndex((m) => m.id === id);
        if (idx === -1) {
          return NextResponse.json({ error: "Member not found" }, { status: 404 });
        }

        if (operation === "delete") {
          const removed = db.members[idx];
          db.members.splice(idx, 1);
          appendAuditLog(db, actorName, actorRole, "Permanently deleted member record", `${removed.id} (${removed.fullName})`);
          return commitDb(db, session);
        }

        const member = db.members[idx];
        const statusMap: Record<Exclude<typeof operation, "delete">, ApprovalStatus> = {
          approve: "Approved",
          reject: "Rejected",
          suspend: "Suspended",
          block: "Blocked",
          deactivate: "Deactivated",
          restore: "Approved",
        };
        const nextStatus = statusMap[operation];
        member.status = nextStatus;
        if (operation === "reject" && reason) {
          member.rejectionReason = reason;
        } else if (operation === "approve" || operation === "restore") {
          member.rejectionReason = undefined;
        }

        member.history.unshift({
          timestamp: nowIstString(),
          actor: `${actorName} (${actorRole})`,
          action: `Status changed to ${nextStatus}`,
          note: reason,
        });

        if (operation === "approve") {
          pushNotification(
            db,
            member.id,
            "Membership Approved & Digital ID Issued",
            `Congratulations ${member.fullName}! Your membership (${member.id}) is now Approved. Your Digital QR ID Card is active.`,
            "Email"
          );
          if (member.email) {
            void sendTransactionalEmail({
              to: member.email,
              subject: `Membership Approved & Digital QR ID Issued (${member.id})`,
              text: `Congratulations ${member.fullName},\n\nYour GT ECA Meena Association membership (${member.id}) has been Approved. Sign in to the Member Portal to download your QR Digital ID Card and Certificate.\n\nJai Meenesh,\nMembership Committee`,
            });
          }
        } else if (operation === "reject") {
          pushNotification(
            db,
            member.id,
            "Membership Application Update",
            `Your registration (${member.id}) was not approved.${reason ? ` Reason: ${reason}` : ""}`,
            "Email"
          );
          if (member.email) {
            void sendTransactionalEmail({
              to: member.email,
              subject: `Membership Application Update (${member.id})`,
              text: `Dear ${member.fullName},\n\nYour membership application (${member.id}) was not approved.${reason ? `\nReason: ${reason}` : ""}\n\nPlease contact the Membership Coordinator or raise a ticket in the portal.`,
            });
          }
        }

        appendAuditLog(
          db,
          actorName,
          actorRole,
          `Member ${operation} -> ${nextStatus}${reason ? ` (${reason})` : ""}`,
          member.id
        );
        return commitDb(db, session, { member });
      }

      case "admin_bulk_import": {
        const auth = requireAdmin();
        if (!auth.ok) return auth.res;
        const { actorName, actorRole } = auth;
        if (!hasGranularPermission(db.rolePermissions, actorRole, "add")) {
          return NextResponse.json({ error: `Role '${actorRole}' lacks 'Add' permission.` }, { status: 403 });
        }
        let importedCount = 0;
        let skippedDuplicates = 0;
        for (const row of data.payload.rows) {
          const emailLower = row.email.trim().toLowerCase();
          const phoneNorm = normalizePhone(row.phone);
          const exists = db.members.some(
            (m) => m.email.toLowerCase() === emailLower || normalizePhone(m.phone) === phoneNorm
          );
          if (exists) {
            skippedDuplicates += 1;
            continue;
          }
          const newMember: Member = {
            id: nextMemberId(db),
            fullName: row.fullName,
            email: row.email,
            phone: row.phone,
            mobileVerified: false,
            emailVerified: false,
            college: "GT ECA Meena Educational & Welfare Association",
            admissionYear: row.admissionYear,
            passingYear: row.passingYear,
            batchYear: row.passingYear,
            department: row.department,
            degree: "B.Tech",
            qualification: "B.Tech (ECA)",
            occupation: row.occupation,
            organization: row.organization,
            designation: row.designation,
            professionGroup: "Engineer",
            category: "Alumni Member",
            city: row.city,
            state: row.state,
            skills: ["Alumni Network"],
            status: "Approved",
            joinedDate: new Date().toISOString().slice(0, 10),
            isMentor: false,
            isBloodDonor: false,
            privacyPublicDirectory: true,
            bio: "Imported via Association CRM Bulk Import.",
            profileCompletion: 0,
            history: [
              {
                timestamp: nowIstString(),
                actor: `${actorName} (${actorRole})`,
                action: "Bulk imported & approved via CSV/Excel",
              },
            ],
          };
          newMember.profileCompletion = computeProfileCompletion(newMember);
          db.members.unshift(newMember);
          importedCount += 1;
        }
        appendAuditLog(
          db,
          actorName,
          actorRole,
          `Bulk imported ${importedCount} members (${skippedDuplicates} duplicates skipped)`,
          "Member CRM"
        );
        return commitDb(db, session, { importedCount, skippedDuplicates });
      }

      case "update_role_permissions": {
        const auth = requireAdmin();
        if (!auth.ok) return auth.res;
        const { actorName, actorRole } = auth;
        if (!hasGranularPermission(db.rolePermissions, actorRole, "manage_settings")) {
          return NextResponse.json(
            { error: `Only roles with 'Manage Settings' permission can edit role permissions.` },
            { status: 403 }
          );
        }
        db.rolePermissions[data.payload.targetRole] = data.payload.permissions;
        appendAuditLog(
          db,
          actorName,
          actorRole,
          `Updated permissions for role '${data.payload.targetRole}' (${data.payload.permissions.join(", ")})`,
          data.payload.targetRole
        );
        return commitDb(db, session);
      }

      case "add_expense": {
        const auth = requireAdmin();
        if (!auth.ok) return auth.res;
        const { actorName, actorRole } = auth;
        if (!hasPermission(actorRole, "manage_finance")) {
          return NextResponse.json({ error: `Role '${actorRole}' cannot record expenses.` }, { status: 403 });
        }
        const expNum = db.expenses.length + 210;
        const expense = {
          id: `EXP-2026-${expNum}`,
          title: data.payload.title,
          fund: data.payload.fund,
          amountInr: data.payload.amountInr,
          beneficiaryOrVendor: data.payload.beneficiaryOrVendor,
          date: new Date().toISOString().slice(0, 10),
          recordedBy: actorName,
          voucherNo: `VCH-2026-0${expNum}`,
        };
        db.expenses.unshift(expense);
        const summary = db.fundSummaries.find((f) => f.fund === data.payload.fund);
        if (summary) {
          summary.utilizedInr += data.payload.amountInr;
        }
        appendAuditLog(
          db,
          actorName,
          actorRole,
          `Recorded ₹${data.payload.amountInr.toLocaleString("en-IN")} expense (${data.payload.fund})`,
          expense.voucherNo
        );
        return commitDb(db, session, { expense });
      }

      case "submit_complaint": {
        if (!session) {
          return NextResponse.json({ error: "Please sign in with OTP before submitting a support ticket." }, { status: 401 });
        }
        if (session.kind === "member" && session.memberId !== data.payload.memberId) {
          return NextResponse.json({ error: "Cannot submit tickets on behalf of another member." }, { status: 403 });
        }
        const comp = {
          id: `CMP-2026-${db.complaints.length + 10}`,
          ...data.payload,
          status: "Open" as const,
          createdAt: new Date().toISOString().slice(0, 10),
        };
        db.complaints.unshift(comp);
        pushNotification(
          db,
          "Admin",
          "New Member Support / Complaint Ticket",
          `${comp.memberName} (${comp.memberId}) submitted: ${comp.subject}`,
          "In-App"
        );
        return commitDb(db, session, { complaint: comp });
      }

      case "resolve_complaint": {
        const auth = requireAdmin();
        if (!auth.ok) return auth.res;
        const { actorName, actorRole } = auth;
        const comp = db.complaints.find((c) => c.id === data.payload.id);
        if (!comp) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
        comp.status = data.payload.status;
        if (data.payload.resolutionNote) comp.resolutionNote = data.payload.resolutionNote;
        appendAuditLog(
          db,
          actorName,
          actorRole,
          `Updated complaint ${comp.id} to ${comp.status}`,
          comp.memberId
        );
        return commitDb(db, session);
      }

      case "mark_notification_read": {
        const n = db.notifications.find((x) => x.id === data.payload.id);
        if (n) {
          if (n.recipientTarget === "Admin" && session?.kind !== "admin") {
            return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
          }
          if (
            n.recipientTarget !== "Admin" &&
            (!session || (session.kind === "member" && session.memberId !== n.recipientTarget))
          ) {
            return NextResponse.json({ error: "Sign in required to update notifications." }, { status: 401 });
          }
          n.read = true;
        }
        return commitDb(db, session);
      }

      case "apply_scholarship": {
        if (session?.kind === "member" && session.memberId !== data.payload.memberId) {
          return NextResponse.json({ error: "Cannot submit scholarship application for another member." }, { status: 403 });
        }
        const sch = db.scholarships.find((s) => s.id === data.payload.scholarshipId);
        if (!sch) {
          return NextResponse.json({ error: "Scholarship not found" }, { status: 404 });
        }
        const suffix = (db.scholarshipApplications.length + 310).toString();
        const app = {
          id: `APP-2026-${suffix}`,
          scholarshipId: sch.id,
          scholarshipTitle: sch.title,
          studentName: data.payload.studentName,
          memberId: data.payload.memberId,
          batchOrYear: data.payload.batchOrYear,
          percentage: data.payload.percentage,
          familyIncomeInr: data.payload.familyIncomeInr,
          statement: data.payload.statement,
          documentsUploaded:
            data.payload.documentsUploaded && data.payload.documentsUploaded.length > 0
              ? data.payload.documentsUploaded
              : ["Academic_Marksheet.pdf", "Income_Declaration.pdf"],
          documentUrls:
            data.payload.documentUrls && data.payload.documentUrls.length > 0
              ? data.payload.documentUrls
              : undefined,
          status: "Submitted" as const,
          submittedAt: new Date().toISOString().slice(0, 10),
          receiptCode: `RCPT-SCH-${suffix}`,
        };
        db.scholarshipApplications.unshift(app);
        return commitDb(db, session, { application: app });
      }

      case "submit_welfare": {
        if (session?.kind === "member" && session.memberId !== data.payload.memberId) {
          return NextResponse.json({ error: "Cannot submit welfare request for another member." }, { status: 403 });
        }
        const suffix = (db.welfareRequests.length + 125).toString();
        const reqItem = {
          id: `WLF-2026-${suffix}`,
          ...data.payload,
          status: "Submitted" as const,
          assignedMember: "Welfare Committee Desk",
          submittedAt: new Date().toISOString().slice(0, 10),
        };
        db.welfareRequests.unshift(reqItem);
        return commitDb(db, session, { welfareRequest: reqItem });
      }

      case "create_donation": {
        const suffix = (db.donations.length + 510).toString();
        const donation = {
          id: `DON-2026-${suffix}`,
          receiptNo: `ECAM/2026/${suffix}`,
          donorName: data.payload.isAnonymous ? "Anonymous Well-Wisher" : data.payload.donorName,
          isAnonymous: data.payload.isAnonymous,
          fund: data.payload.fund,
          amountInr: data.payload.amountInr,
          paymentMode: data.payload.paymentMode,
          date: new Date().toISOString().slice(0, 10),
          purposeNote: data.payload.purposeNote,
        };
        db.donations.unshift(donation);
        const summary = db.fundSummaries.find((f) => f.fund === data.payload.fund);
        if (summary) {
          summary.collectedInr += data.payload.amountInr;
        }
        if (session?.kind === "member") {
          const donorMember = db.members.find((m) => m.id === session.memberId);
          if (donorMember?.email) {
            void sendTransactionalEmail({
              to: donorMember.email,
              subject: `Official Contribution Receipt ${donation.receiptNo} — GT ECA Meena Association`,
              text: `Dear ${donation.donorName},\n\nThank you for your contribution of ₹${donation.amountInr.toLocaleString("en-IN")} towards ${donation.fund}.\nReceipt Number: ${donation.receiptNo}\nMode: ${donation.paymentMode}\nDate: ${donation.date}\n\nJai Meenesh,\nFinance & Treasurer Desk`,
            });
          }
        }
        return commitDb(db, session, { donation }, req);
      }

      case "book_mentorship": {
        const mentor = db.mentors.find((m) => m.id === data.payload.mentorId);
        if (!mentor) {
          return NextResponse.json({ error: "Mentor not found" }, { status: 404 });
        }
        const booking = {
          id: `MBK-${Date.now().toString().slice(-4)}`,
          mentorId: mentor.id,
          mentorName: mentor.name,
          studentName: data.payload.studentName,
          topic: data.payload.topic,
          preferredSlot: data.payload.preferredSlot,
          status: "Requested" as const,
          createdAt: new Date().toISOString().slice(0, 10),
        };
        db.mentorshipBookings.unshift(booking);
        return commitDb(db, session, { booking });
      }

      case "register_event": {
        const ev = db.events.find((e) => e.id === data.payload.eventId);
        if (!ev) {
          return NextResponse.json({ error: "Event not found" }, { status: 404 });
        }
        const code = `PASS-${ev.id.slice(-2)}-${Date.now().toString().slice(-4)}`;
        const reg = {
          id: `EVR-${Date.now().toString().slice(-4)}`,
          eventId: ev.id,
          eventTitle: ev.title,
          attendeeName: data.payload.attendeeName,
          memberId: data.payload.memberId,
          passCode: code,
          checkedIn: false,
          registeredAt: new Date().toISOString().slice(0, 10),
        };
        ev.registrationsCount += 1;
        db.eventRegistrations.unshift(reg);
        return commitDb(db, session, { registration: reg });
      }

      case "post_opportunity": {
        const job = {
          id: `JOB-2026-${(db.opportunities.length + 10).toString()}`,
          ...data.payload,
          isApproved: true,
          interests: [],
        };
        db.opportunities.unshift(job);
        return commitDb(db, session, { opportunity: job });
      }

      case "express_job_interest": {
        if (!session) {
          return NextResponse.json(
            { error: "Please sign in to express interest in this opportunity." },
            { status: 401 }
          );
        }
        const job = db.opportunities.find((j) => j.id === data.payload.jobId);
        if (!job) return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
        const requesterMember = session.kind === "member" ? db.members.find((m) => m.id === session.memberId) : null;
        const interestMemberId = session.kind === "member" ? session.memberId : session.role;
        const interestMemberName = session.kind === "member" ? session.fullName : session.actorName;
        if (!job.interests) job.interests = [];
        if (job.interests.some((i) => i.memberId === interestMemberId)) {
          return NextResponse.json(
            { error: "You have already expressed interest in this opportunity." },
            { status: 409 }
          );
        }
        const interest = {
          id: `JIN-${Date.now().toString().slice(-6)}`,
          memberId: interestMemberId,
          memberName: interestMemberName,
          message: data.payload.message,
          createdAt: nowIstString(),
        };
        job.interests.push(interest);
        const notifyTarget = job.referrerMemberId || "Admin";
        pushNotification(
          db,
          notifyTarget,
          `New interest in "${job.title}"`,
          `${interestMemberName} (${requesterMember?.email || requesterMember?.phone || "Member Portal"}) is interested. ${
            data.payload.message ? `Note: ${data.payload.message}` : ""
          }`,
          "In-App"
        );
        return commitDb(db, session, { opportunity: job }, req);
      }

      case "post_help_request": {
        if (!session) {
          return NextResponse.json(
            { error: "Please sign in as a verified member to post on the Help & Support Desk." },
            { status: 401 }
          );
        }
        if (session.kind === "member" && session.memberId !== data.payload.authorId) {
          return NextResponse.json({ error: "Cannot post a help request under another member's ID." }, { status: 403 });
        }
        const helpRequest = {
          id: `HLP-2026-${(db.helpRequests.length + 101).toString()}`,
          authorId: data.payload.authorId,
          authorName: data.payload.authorName,
          authorBatch: data.payload.authorBatch,
          category: data.payload.category,
          title: data.payload.title,
          description: data.payload.description,
          city: data.payload.city,
          status: "Open" as const,
          createdAt: nowIstString(),
          replies: [],
        };
        db.helpRequests.unshift(helpRequest);
        return commitDb(db, session, { helpRequest }, req);
      }

      case "reply_help_request": {
        if (!session) {
          return NextResponse.json({ error: "Please sign in to reply on the Help & Support Desk." }, { status: 401 });
        }
        const helpRequest = db.helpRequests.find((h) => h.id === data.payload.helpRequestId);
        if (!helpRequest) return NextResponse.json({ error: "Help request not found." }, { status: 404 });
        const reply = {
          id: `HLR-${Date.now().toString().slice(-6)}`,
          authorId: session.kind === "member" ? session.memberId : session.role,
          authorName: session.kind === "member" ? session.fullName : session.actorName,
          text: data.payload.text,
          createdAt: nowIstString(),
        };
        helpRequest.replies.push(reply);
        pushNotification(
          db,
          helpRequest.authorId,
          `New reply on "${helpRequest.title}"`,
          `${reply.authorName} replied: ${data.payload.text.slice(0, 140)}`,
          "In-App"
        );
        return commitDb(db, session, { helpRequest }, req);
      }

      case "resolve_help_request": {
        if (!session) {
          return NextResponse.json({ error: "Please sign in to update this request." }, { status: 401 });
        }
        const helpRequest = db.helpRequests.find((h) => h.id === data.payload.helpRequestId);
        if (!helpRequest) return NextResponse.json({ error: "Help request not found." }, { status: 404 });
        const isOwner = session.kind === "member" && session.memberId === helpRequest.authorId;
        if (!isOwner && session.kind !== "admin") {
          return NextResponse.json(
            { error: "Only the original poster or an officer can close this request." },
            { status: 403 }
          );
        }
        helpRequest.status = "Resolved";
        return commitDb(db, session, { helpRequest }, req);
      }

      case "post_blood_request": {
        if (!session) {
          return NextResponse.json(
            { error: "Please sign in as a verified member to post an urgent blood request." },
            { status: 401 }
          );
        }
        if (session.kind === "member" && session.memberId !== data.payload.requesterId) {
          return NextResponse.json({ error: "Cannot post a blood request under another member's ID." }, { status: 403 });
        }
        const bloodRequest = {
          id: `BLD-2026-${(db.bloodRequests.length + 101).toString()}`,
          requesterId: data.payload.requesterId,
          requesterName: data.payload.requesterName,
          patientName: data.payload.patientName,
          bloodGroup: data.payload.bloodGroup,
          unitsNeeded: data.payload.unitsNeeded,
          city: data.payload.city,
          hospital: data.payload.hospital,
          urgency: data.payload.urgency,
          contactPhone: data.payload.contactPhone,
          status: "Open" as const,
          createdAt: nowIstString(),
          responses: [],
        };
        db.bloodRequests.unshift(bloodRequest);
        const matchingDonors = db.members.filter(
          (m) => m.isBloodDonor && m.bloodGroup === bloodRequest.bloodGroup && m.status === "Approved"
        );
        for (const donor of matchingDonors) {
          pushNotification(
            db,
            donor.id,
            `Urgent: ${bloodRequest.bloodGroup} blood needed in ${bloodRequest.city}`,
            `${bloodRequest.patientName} needs ${bloodRequest.unitsNeeded} unit(s) at ${bloodRequest.hospital}. Contact: ${bloodRequest.contactPhone}`,
            "In-App"
          );
        }
        return commitDb(db, session, { bloodRequest, notifiedDonors: matchingDonors.length }, req);
      }

      case "respond_blood_request": {
        if (!session) {
          return NextResponse.json({ error: "Please sign in to respond to this blood request." }, { status: 401 });
        }
        const bloodRequest = db.bloodRequests.find((b) => b.id === data.payload.bloodRequestId);
        if (!bloodRequest) return NextResponse.json({ error: "Blood request not found." }, { status: 404 });
        const donorMember = session.kind === "member" ? db.members.find((m) => m.id === session.memberId) : null;
        const donorId = session.kind === "member" ? session.memberId : session.role;
        if (bloodRequest.responses.some((r) => r.donorId === donorId)) {
          return NextResponse.json({ error: "You have already responded to this request." }, { status: 409 });
        }
        const donorName = session.kind === "member" ? session.fullName : session.actorName;
        const response = {
          id: `BLR-${Date.now().toString().slice(-6)}`,
          donorId,
          donorName,
          createdAt: nowIstString(),
        };
        bloodRequest.responses.unshift(response);
        pushNotification(
          db,
          bloodRequest.requesterId,
          `${donorName} responded to your blood request`,
          `${donorName} (${donorMember?.phone || "contact via Member Portal"}) can help with ${bloodRequest.bloodGroup} blood for ${bloodRequest.patientName}.`,
          "In-App"
        );
        return commitDb(db, session, { bloodRequest }, req);
      }

      case "resolve_blood_request": {
        if (!session) {
          return NextResponse.json({ error: "Please sign in to update this request." }, { status: 401 });
        }
        const bloodRequest = db.bloodRequests.find((b) => b.id === data.payload.bloodRequestId);
        if (!bloodRequest) return NextResponse.json({ error: "Blood request not found." }, { status: 404 });
        const isOwner = session.kind === "member" && session.memberId === bloodRequest.requesterId;
        if (!isOwner && session.kind !== "admin") {
          return NextResponse.json(
            { error: "Only the original requester or an officer can close this request." },
            { status: 403 }
          );
        }
        bloodRequest.status = "Fulfilled";
        return commitDb(db, session, { bloodRequest }, req);
      }

      case "request_contact_share": {
        if (!session) {
          return NextResponse.json({ error: "Please sign in to request contact details." }, { status: 401 });
        }
        const target = db.members.find((m) => m.id === data.payload.targetMemberId);
        if (!target) return NextResponse.json({ error: "Member not found." }, { status: 404 });
        const requesterName = session.kind === "member" ? session.fullName : session.actorName;
        pushNotification(
          db,
          target.id,
          `${requesterName} requested your ${data.payload.field === "phone" ? "phone number" : "email"}`,
          `Reason: ${data.payload.reason}. Reply to them directly, or set this detail to "Public" in your Privacy settings to share it in the directory going forward.`,
          "In-App"
        );
        return commitDb(db, session, { ok: true }, req);
      }

      case "submit_achievement": {
        const item = {
          id: `NWS-${Date.now().toString().slice(-4)}`,
          ...data.payload,
          date: new Date().toISOString().slice(0, 10),
          featured: false,
        };
        db.news.unshift(item);
        return commitDb(db, session, { newsItem: item });
      }

      case "create_pitch": {
        if (!session) {
          return NextResponse.json(
            { error: "Please Sign In as a Student, Freelancer, or Alumni to publish a pitch." },
            { status: 401 }
          );
        }
        if (session.kind === "member" && session.memberId !== data.payload.authorId) {
          return NextResponse.json({ error: "Cannot publish a pitch under another member's ID." }, { status: 403 });
        }
        const c = data.payload.selectionCriteria;
        const startupScore = c
          ? c.teamReadinessScore +
            c.communityImpactScore +
            c.prototypeMvpScore +
            c.technicalFeasibilityScore +
            c.sustainabilityAskScore
          : undefined;
        const pitch = {
          id: `PCH-2026-${(db.pitches.length + 101).toString()}`,
          authorId: data.payload.authorId,
          authorName: data.payload.authorName,
          authorBatch: data.payload.authorBatch,
          authorRole: data.payload.authorRole,
          title: data.payload.title,
          category: data.payload.category,
          askType: data.payload.askType,
          fundingGoalInr: data.payload.fundingGoalInr,
          demoUrl: data.payload.demoUrl,
          summary: data.payload.summary,
          tags: data.payload.tags.slice(0, 6),
          startupScore,
          selectionCriteria: c,
          selectionStatus: (startupScore && startupScore >= 70 ? "Shortlisted" : "Open") as
            | "Open"
            | "Shortlisted",
          likesCount: 0,
          likedByIds: [],
          comments: [],
          endorsements: [],
          createdAt: new Date().toISOString().slice(0, 10),
        };
        db.pitches.unshift(pitch);
        return commitDb(db, session, { pitch }, req);
      }

      case "like_pitch": {
        if (!session) {
          return NextResponse.json({ error: "Please Sign In to like or bookmark pitches." }, { status: 401 });
        }
        const pitch = db.pitches.find((p) => p.id === data.payload.pitchId);
        if (!pitch) return NextResponse.json({ error: "Pitch post not found." }, { status: 404 });
        const actorKey = session.kind === "member" ? session.memberId : `admin:${session.actorName}`;
        const already = pitch.likedByIds.includes(actorKey);
        if (already) {
          pitch.likedByIds = pitch.likedByIds.filter((id) => id !== actorKey);
        } else {
          pitch.likedByIds.push(actorKey);
        }
        pitch.likesCount = pitch.likedByIds.length;
        return commitDb(db, session, { pitch }, req);
      }

      case "comment_pitch": {
        if (!session) {
          return NextResponse.json({ error: "Please Sign In to comment on pitches." }, { status: 401 });
        }
        const pitch = db.pitches.find((p) => p.id === data.payload.pitchId);
        if (!pitch) return NextResponse.json({ error: "Pitch post not found." }, { status: 404 });
        const comment = {
          id: `CMT-${Date.now().toString().slice(-5)}`,
          authorId: session.kind === "member" ? session.memberId : session.role,
          authorName: session.kind === "member" ? session.fullName : session.actorName,
          authorRole: session.kind === "member" ? "Member" : `${session.role} (Association)`,
          text: data.payload.text,
          createdAt: nowIstString(),
        };
        pitch.comments.push(comment);
        return commitDb(db, session, { pitch }, req);
      }

      case "support_pitch": {
        if (!session) {
          return NextResponse.json(
            { error: "Please Sign In as an Alumni or Association Officer to proceed with support." },
            { status: 401 }
          );
        }
        const pitch = db.pitches.find((p) => p.id === data.payload.pitchId);
        if (!pitch) return NextResponse.json({ error: "Pitch post not found." }, { status: 404 });
        const supporterMember =
          session.kind === "member" ? db.members.find((m) => m.id === session.memberId) : null;
        const endorsement = {
          id: `END-${Date.now().toString().slice(-5)}`,
          supporterId: session.kind === "member" ? session.memberId : session.role,
          supporterName: session.kind === "member" ? session.fullName : session.actorName,
          supporterBatch:
            session.kind === "member"
              ? `Batch ${supporterMember?.batchYear || "2026"}`
              : session.role,
          supporterType: (session.kind === "admin" ? "Association" : "Alumni") as "Alumni" | "Association",
          actionType: data.payload.actionType,
          amountInr: data.payload.amountInr,
          note: data.payload.note,
          createdAt: nowIstString(),
        };
        pitch.endorsements.unshift(endorsement);
        pitch.selectionStatus =
          data.payload.actionType === "Get / Hire Product" ? "Acquired / Hired" : "Supported";
        pushNotification(
          db,
          pitch.authorId,
          `New ${endorsement.supporterType} Support on "${pitch.title}"`,
          `${endorsement.supporterName} chose "${data.payload.actionType}": ${data.payload.note}`,
          "In-App"
        );
        return commitDb(db, session, { pitch }, req);
      }

      case "admin_shortlist_pitch": {
        const auth = requireAdmin();
        if (!auth.ok) return auth.res;
        const pitch = db.pitches.find((p) => p.id === data.payload.pitchId);
        if (!pitch) return NextResponse.json({ error: "Pitch post not found." }, { status: 404 });
        pitch.selectionStatus = data.payload.selectionStatus;
        appendAuditLog(
          db,
          auth.actorName,
          auth.actorRole,
          `Updated pitch ${pitch.id} status to ${data.payload.selectionStatus}`,
          pitch.authorId
        );
        return commitDb(db, session, { pitch }, req);
      }

      case "vote_poll": {
        if (!session) {
          return NextResponse.json({ error: "Please sign in as a verified member to cast your vote." }, { status: 401 });
        }
        const voterId = session.kind === "member" ? session.memberId : `OFFICER:${session.actorName}`;
        const poll = db.polls.find((p) => p.id === data.payload.pollId);
        if (!poll) {
          return NextResponse.json({ error: "Poll not found." }, { status: 404 });
        }
        if ((poll.status ?? "Open") !== "Open") {
          return NextResponse.json({ error: "Voting for this resolution is closed." }, { status: 400 });
        }
        if (poll.votedMemberIds.includes(voterId)) {
          return NextResponse.json({ error: "You have already recorded your vote for this resolution." }, { status: 409 });
        }
        const opt = poll.options.find((o) => o.id === data.payload.optionId);
        if (!opt) {
          return NextResponse.json({ error: "Selected poll option does not exist." }, { status: 400 });
        }
        opt.votes += 1;
        poll.votedMemberIds.push(voterId);
        appendAuditLog(db, voterId, session.kind === "member" ? "Member" : session.role, `Voted on poll ${poll.id}`, opt.id);
        return commitDb(db, session, { poll }, req);
      }

      case "admin_update": {
        const auth = requireAdmin();
        if (!auth.ok) return auth.res;
        const { actorName, actorRole } = auth;
        const { entity, id, status } = data.payload;
        const permMap = {
          member: "manage_members",
          scholarship_app: "manage_scholarships",
          welfare: "manage_welfare",
          opportunity: "manage_opportunities",
          event: "manage_events",
        } as const;

        if (!hasPermission(actorRole, permMap[entity])) {
          return NextResponse.json(
            { error: `Role '${actorRole}' does not have permission (${permMap[entity]})` },
            { status: 403 }
          );
        }

        if (entity === "member") {
          const m = db.members.find((x) => x.id === id);
          if (m) m.status = status as ApprovalStatus;
        } else if (entity === "scholarship_app") {
          const s = db.scholarshipApplications.find((x) => x.id === id);
          if (s) {
            s.status = status as typeof s.status;
            s.reviewedBy = actorRole;
          }
        } else if (entity === "welfare") {
          const w = db.welfareRequests.find((x) => x.id === id);
          if (w) {
            w.status = status as typeof w.status;
            w.assignedMember = actorName;
          }
        } else if (entity === "opportunity") {
          const o = db.opportunities.find((x) => x.id === id);
          if (o) o.isApproved = status === "Approved";
        } else if (entity === "event") {
          const e = db.events.find((x) => x.id === id);
          if (e) e.isPublished = status === "Published";
        }

        appendAuditLog(db, actorName, actorRole, `Updated ${entity} status to ${status}`, id);
        return commitDb(db, session);
      }
    }
  } catch {
    return NextResponse.json({ error: "Server error processing request" }, { status: 500 });
  }
}
