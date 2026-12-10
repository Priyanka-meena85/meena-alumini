import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  attachSessionCookie,
  AuthSession,
  getSessionFromRequest,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeDatabaseForViewer } from "@/lib/sanitize";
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

export const dynamic = "force-dynamic";
export const revalidate = 0;

function storageHeaders(): Record<string, string> {
  return {
    "Cache-Control": "no-store, max-age=0",
    "X-Platform-Storage": getStorageMode(),
  };
}

async function commitDb(
  db: PlatformDatabase,
  session: AuthSession | null,
  extra: Record<string, unknown> = {}
) {
  await writeDatabase(db);
  return NextResponse.json(
    { ok: true, ...extra, db: sanitizeDatabaseForViewer(db, session) },
    { headers: storageHeaders() }
  );
}

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  const db = await readDatabase();
  return NextResponse.json(sanitizeDatabaseForViewer(db, session), { headers: storageHeaders() });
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
  mobileVerified: z.boolean().default(true),
  emailVerified: z.boolean().default(false),
  college: z.string().default("GT ECA Meena Educational & Welfare Association"),
  admissionYear: z.string().default("2020"),
  passingYear: z.string().optional(),
  batchYear: z.string().min(2),
  department: z.string().min(2),
  degree: z.string().default("B.Tech"),
  qualification: z.string().min(2),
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
  skills: z.array(z.string()).default([]),
  isMentor: z.boolean().default(false),
  isBloodDonor: z.boolean().default(false),
  bloodGroup: z.string().optional(),
  privacyPublicDirectory: z.boolean().default(true),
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
    deadline: z.string().min(4),
    applySummary: z.string().min(8),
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
  submitAchievementSchema,
  adminActionSchema,
]);

export async function POST(req: NextRequest) {
  try {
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
    const data = parsed.data;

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
        const newMember: Member = {
          ...data.payload,
          id: nextMemberId(db),
          passingYear: passing,
          batchYear: passing,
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
        } else if (operation === "reject") {
          pushNotification(
            db,
            member.id,
            "Membership Application Update",
            `Your registration (${member.id}) was not approved.${reason ? ` Reason: ${reason}` : ""}`,
            "Email"
          );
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
          documentsUploaded: ["Academic_Marksheet.pdf", "Income_Declaration.pdf"],
          status: "Submitted" as const,
          submittedAt: new Date().toISOString().slice(0, 10),
          receiptCode: `RCPT-SCH-${suffix}`,
        };
        db.scholarshipApplications.unshift(app);
        return commitDb(db, session, { application: app });
      }

      case "submit_welfare": {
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
        return commitDb(db, session, { donation });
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
        };
        db.opportunities.unshift(job);
        return commitDb(db, session, { opportunity: job });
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
