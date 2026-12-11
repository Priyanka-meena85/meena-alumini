"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BarChart3,
  Bell,
  Briefcase,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  HeartHandshake,
  History,
  Lock,
  LogOut,
  MessageSquareWarning,
  Newspaper,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { isFirebaseConfigured } from "@/lib/firebase-client";
import {
  ALL_ADMIN_ROLES,
  ALL_GRANULAR_PERMISSIONS,
  DEFAULT_GRANULAR_ROLE_PERMISSIONS,
  hasGranularPermission,
  hasPermission,
} from "@/lib/rbac";
import {
  AdminPanelType,
  AdminRole,
  DonationRecord,
  GranularPermission,
  Member,
  MemberProfessionGroup,
  MembershipCategory,
  NewsAchievement,
  ScholarshipApplication,
  WelfareRequest,
} from "@/lib/types";

type AdminSectionTab =
  | "members"
  | "permissions"
  | "scholarships"
  | "welfare"
  | "mentorship"
  | "finance"
  | "content"
  | "events"
  | "opportunities"
  | "notifications"
  | "audit";

const PAGE_SIZE = 6;

function getPreferredTabForRole(role: AdminRole): AdminSectionTab {
  if (role === "Treasurer") return "finance";
  if (role === "Auditor") return "audit";
  if (role === "Education Committee") return "scholarships";
  if (role === "Welfare Committee") return "welfare";
  if (role === "Event Coordinator") return "events";
  if (role === "Content Manager") return "content";
  return "members";
}

const ROLE_DEFAULT_ACTORS: Record<string, string> = {
  "Super Admin": "Super Admin Officer",
  President: "President Desk",
  "Vice President": "Vice President Desk",
  "General Secretary": "General Secretary Desk",
  Treasurer: "CA & Finance Desk",
  "Education Committee": "Education Committee Chair",
  "Welfare Committee": "Welfare Committee Officer",
  "Event Coordinator": "Event Coordination Desk",
  "Membership Coordinator": "Membership Registry Desk",
  "Content Manager": "Editorial & Content Desk",
  Auditor: "Statutory Audit Observer",
};

const DEPARTMENTS = ["CSE", "IT", "ECE", "Electrical", "Mechanical", "Civil", "EIC", "Other"];

const PROFESSION_GROUPS: MemberProfessionGroup[] = [
  "Engineer",
  "Government Officer",
  "Entrepreneur",
  "Teacher / Professor",
  "Doctor",
  "Corporate Professional",
  "Student",
];

const MEMBERSHIP_CATEGORIES: MembershipCategory[] = [
  "Life Member",
  "Alumni Member",
  "Student Member",
  "Patron Member",
  "Honorary Fellow",
];

const FUND_OPTIONS: DonationRecord["fund"][] = [
  "Scholarship Fund",
  "Student Emergency Fund",
  "Education Development Fund",
  "General Welfare Fund",
  "Girls Empowerment Fund",
];

const NEWS_CATEGORIES: NewsAchievement["category"][] = [
  "Announcement",
  "Student Achievement",
  "Alumni Achievement",
  "Govt Notification",
  "Welfare Report",
];

const SCHOLARSHIP_STATUSES: ScholarshipApplication["status"][] = [
  "Under Review",
  "Committee Verified",
  "Approved",
  "Disbursed",
  "Rejected",
];

const WELFARE_STATUSES: WelfareRequest["status"][] = [
  "Assigned",
  "Verification",
  "Approved",
  "Resolved",
];

const SAMPLE_CSV_BATCH = `fullName,email,phone,department,admissionYear,passingYear,city,state,occupation,organization,designation
Er. Rohitashwa Meena,rohit.meena2019@ecameena.org,+91 98291 44501,CSE,2015,2019,Bengaluru,Karnataka,Software Engineer,CloudScale Labs,Senior SDE
Priya Meena,priya.meena2021@ecameena.org,+91 98291 44502,ECE,2017,2021,Jaipur,Rajasthan,Junior Engineer,JVVNL,Assistant Engineer
Deepak Kumar Meena,deepak.meena2023@ecameena.org,+91 98291 44503,Mechanical,2019,2023,Pune,Maharashtra,Design Engineer,Tata Technologies,GET`;

interface ParsedImportRow {
  fullName: string;
  email: string;
  phone: string;
  department: string;
  admissionYear: string;
  passingYear: string;
  city: string;
  state: string;
  occupation: string;
  organization: string;
  designation: string;
  valid: boolean;
}

interface MemberFormState {
  fullName: string;
  email: string;
  phone: string;
  gender: string;
  department: string;
  admissionYear: string;
  passingYear: string;
  degree: string;
  qualification: string;
  occupation: string;
  organization: string;
  designation: string;
  professionGroup: MemberProfessionGroup;
  category: MembershipCategory;
  address: string;
  city: string;
  state: string;
  linkedinUrl: string;
  bloodGroup: string;
  bio: string;
  skillsText: string;
  status: "Pending" | "Approved";
  assignedAdminRole: string;
  mobileVerified: boolean;
  emailVerified: boolean;
  isMentor: boolean;
  isBloodDonor: boolean;
  privacyPublicDirectory: boolean;
}

const EMPTY_MEMBER_FORM: MemberFormState = {
  fullName: "",
  email: "",
  phone: "",
  gender: "Male",
  department: "CSE",
  admissionYear: "2018",
  passingYear: "2022",
  degree: "B.Tech",
  qualification: "B.Tech (ECA)",
  occupation: "",
  organization: "",
  designation: "",
  professionGroup: "Engineer",
  category: "Alumni Member",
  address: "",
  city: "Jaipur",
  state: "Rajasthan",
  linkedinUrl: "",
  bloodGroup: "",
  bio: "",
  skillsText: "",
  status: "Approved",
  assignedAdminRole: "",
  mobileVerified: true,
  emailVerified: false,
  isMentor: false,
  isBloodDonor: false,
  privacyPublicDirectory: true,
};

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function escapeCsvCell(val: string | number | boolean | undefined): string {
  const raw = String(val ?? "").replace(/\u0000/g, "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (safe.includes(",") || safe.includes('"') || safe.includes("\n")) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsvBatch(raw: string): ParsedImportRow[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const firstCells = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCells[0]?.includes("name") ||
    firstCells[1]?.includes("email") ||
    firstCells[2]?.includes("phone");
  const dataLines = hasHeader ? lines.slice(1) : lines;

  return dataLines.map((line) => {
    const cols = splitCsvLine(line);
    const fullName = cols[0] || "";
    const email = cols[1] || "";
    const phone = cols[2] || "";
    const department = cols[3] || "CSE";
    const admissionYear = cols[4] || "2018";
    const passingYear = cols[5] || "2022";
    const city = cols[6] || "Jaipur";
    const state = cols[7] || "Rajasthan";
    const occupation = cols[8] || "Software Engineer";
    const organization = cols[9] || "Tech Partner";
    const designation = cols[10] || "Engineer";
    const valid =
      fullName.length >= 2 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
      phone.replace(/\D/g, "").length >= 8;

    return {
      fullName,
      email,
      phone,
      department,
      admissionYear,
      passingYear,
      city,
      state,
      occupation,
      organization,
      designation,
      valid,
    };
  });
}

function getStatusBadgeClass(status: string): string {
  if (status === "Approved" || status === "Disbursed" || status === "Resolved" || status === "Published") {
    return "bg-navy text-ivory border border-navy";
  }
  if (status === "Pending" || status === "Under Review" || status === "Submitted" || status === "In Review" || status === "Requested") {
    return "bg-gold/15 text-gold-deep border border-gold/50";
  }
  if (status === "Committee Verified" || status === "Verification" || status === "Assigned" || status === "Confirmed") {
    return "bg-ivory-soft text-navy border border-navy/25";
  }
  if (status === "Blocked" || status === "Urgent") {
    return "bg-navy-deep text-gold border border-gold/60";
  }
  return "bg-navy/10 text-navy/80 border border-navy/25";
}

function getDefaultPanelForRole(role: AdminRole): AdminPanelType {
  if (role === "Treasurer" || role === "Auditor") return "finance_treasurer";
  if (role === "Content Manager" || role === "Event Coordinator") return "content_management";
  if (
    role === "President" ||
    role === "Vice President" ||
    role === "General Secretary" ||
    role === "Education Committee" ||
    role === "Welfare Committee" ||
    role === "Membership Coordinator"
  ) {
    return "association_management";
  }
  return "super_admin";
}

function getPanelTabs(panel: AdminPanelType): { id: AdminSectionTab; label: string }[] {
  switch (panel) {
    case "super_admin":
      return [
        { id: "members", label: "Member CRM" },
        { id: "permissions", label: "Permission Builder" },
        { id: "scholarships", label: "Scholarships" },
        { id: "welfare", label: "Welfare" },
        { id: "finance", label: "Finance" },
        { id: "content", label: "Content & News" },
        { id: "events", label: "Events" },
        { id: "opportunities", label: "Jobs" },
        { id: "notifications", label: "Notifications & Complaints" },
        { id: "audit", label: "Audit Logs" },
      ];
    case "association_management":
      return [
        { id: "members", label: "Member Approvals & CRM" },
        { id: "scholarships", label: "Scholarships" },
        { id: "welfare", label: "Welfare Cases" },
        { id: "mentorship", label: "Mentorship" },
        { id: "notifications", label: "Notifications & Complaints" },
      ];
    case "finance_treasurer":
      return [
        { id: "finance", label: "Donations, Vouchers & Funds" },
        { id: "audit", label: "Finance Audit Logs" },
      ];
    case "content_management":
      return [
        { id: "content", label: "News & Achievements" },
        { id: "events", label: "Events" },
        { id: "opportunities", label: "Jobs & Referrals" },
      ];
  }
}

function RbacLockNotice({
  activeRole,
  requiredPermission,
  moduleTitle,
}: {
  activeRole: AdminRole;
  requiredPermission: string;
  moduleTitle: string;
}) {
  return (
    <div className="bg-navy text-ivory rounded-xl p-5 border border-gold/50 flex flex-col sm:flex-row items-start sm:items-center gap-4">
      <div className="w-10 h-10 rounded-lg bg-gold/20 border border-gold/60 flex items-center justify-center shrink-0">
        <Lock className="w-5 h-5 text-gold" />
      </div>
      <div className="space-y-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-gold">
          RBAC Governance Lock · {requiredPermission}
        </p>
        <h3 className="text-base font-bold text-ivory">
          Role &ldquo;{activeRole}&rdquo; does not hold access to {moduleTitle}
        </h3>
        <p className="text-xs text-ivory/80 leading-relaxed">
          Sign in as an authorized officer (such as <strong>Super Admin</strong> or the designated committee
          officer) or update granular permissions in the Custom Permission Builder.
        </p>
      </div>
    </div>
  );
}

function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-ivory-soft border border-navy/15 rounded-xl p-8 text-center space-y-2">
      <p className="text-sm font-semibold text-navy">{title}</p>
      <p className="text-xs text-navy/70 max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-navy/25 bg-ivory text-xs font-semibold text-navy hover:bg-navy hover:text-ivory transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default function AdminPortalPage() {
  const { db, isLoaded, session, sessionLoaded, loginAdmin, loginWithGoogle, logout, mutatePlatform, notify } =
    usePlatform();

  // Role & Panel State
  const [activeRole, setActiveRole] = useState<AdminRole>("Super Admin");
  const [actorName, setActorName] = useState<string>(ROLE_DEFAULT_ACTORS["Super Admin"]);
  const [activePanel, setActivePanel] = useState<AdminPanelType>("super_admin");
  const [activeTab, setActiveTab] = useState<AdminSectionTab>("members");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Admin Officer Sign-In Gate State
  const [loginRole, setLoginRole] = useState<AdminRole>("Super Admin");
  const [loginName, setLoginName] = useState<string>(ROLE_DEFAULT_ACTORS["Super Admin"]);
  const [loginPasscode, setLoginPasscode] = useState("");
  const [loginMfaCode, setLoginMfaCode] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isGoogleLoggingIn, setIsGoogleLoggingIn] = useState(false);

  useEffect(() => {
    if (session?.kind === "admin") {
      setActiveRole(session.role);
      setActorName(session.actorName);
      const nextPanel = getDefaultPanelForRole(session.role);
      setActivePanel(nextPanel);
      setActiveTab(getPreferredTabForRole(session.role));
    }
  }, [session]);

  // Member CRM Filter & Pagination State
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDepartment, setFilterDepartment] = useState("All");
  const [filterAdmissionYear, setFilterAdmissionYear] = useState("All");
  const [filterPassingYear, setFilterPassingYear] = useState("All");
  const [filterCity, setFilterCity] = useState("All");
  const [filterState, setFilterState] = useState("All");
  const [filterProfessionGroup, setFilterProfessionGroup] = useState("All");
  const [filterStatus, setFilterStatus] = useState<string>("All");
  const [filterVerification, setFilterVerification] = useState<"All" | "Verified" | "Unverified">("All");
  const [currentPage, setCurrentPage] = useState(1);

  // Member CRM Modals
  const [viewMemberId, setViewMemberId] = useState<string | null>(null);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [editMemberId, setEditMemberId] = useState<string | null>(null);
  const [memberForm, setMemberForm] = useState<MemberFormState>(EMPTY_MEMBER_FORM);
  const [rejectTarget, setRejectTarget] = useState<Member | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [csvRawText, setCsvRawText] = useState("");
  const [importSummary, setImportSummary] = useState<{ importedCount: number; skippedDuplicates: number } | null>(null);

  // Permission Builder State
  const [newRoleName, setNewRoleName] = useState("");

  // Finance Expense Voucher Form State
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseFund, setExpenseFund] = useState<DonationRecord["fund"]>("Scholarship Fund");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseVendor, setExpenseVendor] = useState("");

  // Content News Form State
  const [newsTitle, setNewsTitle] = useState("");
  const [newsCategory, setNewsCategory] = useState<NewsAchievement["category"]>("Announcement");
  const [newsSummary, setNewsSummary] = useState("");

  // Complaints State
  const [complaintNotes, setComplaintNotes] = useState<Record<string, string>>({});

  // Audit Log Filter State
  const [auditSearch, setAuditSearch] = useState("");
  const [auditRoleFilter, setAuditRoleFilter] = useState("All");

  // Combined Role List (default + custom roles stored in db.rolePermissions)
  const allRoles = useMemo(() => {
    const keys = Object.keys(db.rolePermissions || {});
    return Array.from(new Set([...ALL_ADMIN_ROLES, ...keys]));
  }, [db.rolePermissions]);

  // Granular & Module Permissions for activeRole
  const rolePerms = useMemo(() => {
    const canView = hasGranularPermission(db.rolePermissions, activeRole, "view");
    const canAdd = hasGranularPermission(db.rolePermissions, activeRole, "add");
    const canEdit = hasGranularPermission(db.rolePermissions, activeRole, "edit");
    const canApprove = hasGranularPermission(db.rolePermissions, activeRole, "approve");
    const canReject = hasGranularPermission(db.rolePermissions, activeRole, "reject");
    const canDelete = hasGranularPermission(db.rolePermissions, activeRole, "delete");
    const canExport = hasGranularPermission(db.rolePermissions, activeRole, "export");
    const canManageSettings = hasGranularPermission(db.rolePermissions, activeRole, "manage_settings");

    const modMembers = hasPermission(activeRole, "manage_members");
    const modScholarships = hasPermission(activeRole, "manage_scholarships");
    const modWelfare = hasPermission(activeRole, "manage_welfare");
    const modFinanceWrite = hasPermission(activeRole, "manage_finance");
    const modFinanceRead = hasPermission(activeRole, "view_finance_readonly");
    const modContent = hasPermission(activeRole, "manage_content");
    const modEvents = hasPermission(activeRole, "manage_events");
    const modOpportunities = hasPermission(activeRole, "manage_opportunities");
    const modCommittee = hasPermission(activeRole, "manage_committee");
    const modAudit = hasPermission(activeRole, "view_audit_logs");
    const modSettings = hasPermission(activeRole, "manage_settings");

    return {
      canView,
      canAdd,
      canEdit,
      canApprove,
      canReject,
      canDelete,
      canExport,
      canManageSettings,
      modMembers,
      modScholarships,
      modWelfare,
      modFinanceWrite,
      modFinanceRead,
      modContent,
      modEvents,
      modOpportunities,
      modCommittee,
      modAudit,
      modSettings,
      crmCanAdd: modMembers && canAdd,
      crmCanEdit: modMembers && canEdit,
      crmCanApprove: modMembers && canApprove,
      crmCanReject: modMembers && canReject,
      crmCanDelete: modMembers && canDelete,
    };
  }, [db.rolePermissions, activeRole]);

  // Panel Switching Handler
  const handlePanelSelect = (panel: AdminPanelType) => {
    setActivePanel(panel);
    const tabs = getPanelTabs(panel);
    if (!tabs.some((t) => t.id === activeTab)) {
      setActiveTab(tabs[0].id);
    }
  };

  // CRM KPI Metrics
  const pendingMembers = useMemo(
    () => db.members.filter((m) => m.status === "Pending"),
    [db.members]
  );

  const crmKpis = useMemo(() => {
    const total = db.members.length;
    const approved = db.members.filter((m) => m.status === "Approved").length;
    const pending = pendingMembers.length;
    const inactive = db.members.filter((m) =>
      ["Suspended", "Blocked", "Deactivated", "Rejected"].includes(m.status)
    ).length;
    return { total, approved, pending, inactive };
  }, [db.members, pendingMembers.length]);

  // Department & Passing Year Quick Report Counts
  const departmentCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of db.members) {
      map[m.department] = (map[m.department] || 0) + 1;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [db.members]);

  const passingYearCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of db.members) {
      const yr = m.passingYear || m.batchYear;
      map[yr] = (map[yr] || 0) + 1;
    }
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [db.members]);

  // Distinct Filter Dropdown Values
  const filterOptions = useMemo(() => {
    const departments = Array.from(new Set(db.members.map((m) => m.department))).sort();
    const admissionYears = Array.from(new Set(db.members.map((m) => m.admissionYear))).sort((a, b) => b.localeCompare(a));
    const passingYears = Array.from(new Set(db.members.map((m) => m.passingYear || m.batchYear))).sort((a, b) =>
      b.localeCompare(a)
    );
    const cities = Array.from(new Set(db.members.map((m) => m.city))).sort();
    const states = Array.from(new Set(db.members.map((m) => m.state))).sort();
    return { departments, admissionYears, passingYears, cities, states };
  }, [db.members]);

  // Filtered Members
  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return db.members.filter((m) => {
      if (q) {
        const match =
          m.fullName.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q) ||
          m.phone.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (filterDepartment !== "All" && m.department !== filterDepartment) return false;
      if (filterAdmissionYear !== "All" && m.admissionYear !== filterAdmissionYear) return false;
      if (filterPassingYear !== "All" && (m.passingYear || m.batchYear) !== filterPassingYear) return false;
      if (filterCity !== "All" && m.city !== filterCity) return false;
      if (filterState !== "All" && m.state !== filterState) return false;
      if (filterProfessionGroup !== "All" && m.professionGroup !== filterProfessionGroup) return false;
      if (filterStatus !== "All" && m.status !== filterStatus) return false;
      if (filterVerification === "Verified" && !(m.mobileVerified && m.emailVerified)) return false;
      if (filterVerification === "Unverified" && m.mobileVerified && m.emailVerified) return false;
      return true;
    });
  }, [
    db.members,
    searchQuery,
    filterDepartment,
    filterAdmissionYear,
    filterPassingYear,
    filterCity,
    filterState,
    filterProfessionGroup,
    filterStatus,
    filterVerification,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedMembers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredMembers.slice(start, start + PAGE_SIZE);
  }, [filteredMembers, safePage]);

  const viewedMember = useMemo(
    () => db.members.find((m) => m.id === viewMemberId) || null,
    [db.members, viewMemberId]
  );

  const [viewRoleDraft, setViewRoleDraft] = useState("");
  useEffect(() => {
    setViewRoleDraft(viewedMember?.assignedAdminRole || "");
  }, [viewedMember?.id, viewedMember?.assignedAdminRole]);

  const handleSaveViewModalRole = async () => {
    if (!viewedMember) return;
    setBusyKey(`view-role-${viewedMember.id}`);
    const res = await mutatePlatform("admin_edit_member", {
      actorName: actorName.trim() || activeRole,
      actorRole: activeRole,
      id: viewedMember.id,
      updates: { assignedAdminRole: viewRoleDraft },
    });
    if (res.ok) {
      notify(
        viewRoleDraft
          ? `Assigned '${viewRoleDraft}' role to ${viewedMember.fullName} for Google OAuth Admin sign-in.`
          : `Cleared Admin role assignment for ${viewedMember.fullName}.`
      );
    }
    setBusyKey(null);
  };

  const hasActiveCrmFilters =
    searchQuery !== "" ||
    filterDepartment !== "All" ||
    filterAdmissionYear !== "All" ||
    filterPassingYear !== "All" ||
    filterCity !== "All" ||
    filterState !== "All" ||
    filterProfessionGroup !== "All" ||
    filterStatus !== "All" ||
    filterVerification !== "All";

  const resetCrmFilters = () => {
    setSearchQuery("");
    setFilterDepartment("All");
    setFilterAdmissionYear("All");
    setFilterPassingYear("All");
    setFilterCity("All");
    setFilterState("All");
    setFilterProfessionGroup("All");
    setFilterStatus("All");
    setFilterVerification("All");
    setCurrentPage(1);
  };

  // Parsed Bulk Import Preview
  const parsedImportRows = useMemo(() => parseCsvBatch(csvRawText), [csvRawText]);
  const validImportRows = useMemo(() => parsedImportRows.filter((r) => r.valid), [parsedImportRows]);

  // Filtered Audit Logs
  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return db.auditLogs.filter((log) => {
      if (auditRoleFilter !== "All" && log.actorRole !== auditRoleFilter) return false;
      if (q) {
        return (
          log.actorName.toLowerCase().includes(q) ||
          log.actorRole.toLowerCase().includes(q) ||
          log.action.toLowerCase().includes(q) ||
          log.target.toLowerCase().includes(q) ||
          log.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [db.auditLogs, auditSearch, auditRoleFilter]);

  const unreadAdminNotifications = useMemo(
    () => db.notifications.filter((n) => n.recipientTarget === "Admin" && !n.read).length,
    [db.notifications]
  );

  const openComplaintsCount = useMemo(
    () => db.complaints.filter((c) => c.status !== "Resolved").length,
    [db.complaints]
  );

  // Member CRM Mutations
  const openAddMemberModal = () => {
    setMemberForm(EMPTY_MEMBER_FORM);
    setEditMemberId(null);
    setAddMemberOpen(true);
  };

  const openEditMemberModal = (m: Member) => {
    setMemberForm({
      fullName: m.fullName,
      email: m.email,
      phone: m.phone,
      gender: m.gender || "Male",
      department: m.department,
      admissionYear: m.admissionYear,
      passingYear: m.passingYear || m.batchYear,
      degree: m.degree,
      qualification: m.qualification,
      occupation: m.occupation,
      organization: m.organization,
      designation: m.designation,
      professionGroup: m.professionGroup,
      category: m.category,
      address: m.address || "",
      city: m.city,
      state: m.state,
      linkedinUrl: m.linkedinUrl || "",
      bloodGroup: m.bloodGroup || "",
      bio: m.bio,
      skillsText: m.skills.join(", "),
      status: m.status === "Pending" ? "Pending" : "Approved",
      assignedAdminRole: m.assignedAdminRole || "",
      mobileVerified: m.mobileVerified,
      emailVerified: m.emailVerified,
      isMentor: m.isMentor,
      isBloodDonor: m.isBloodDonor,
      privacyPublicDirectory: m.privacyPublicDirectory,
    });
    setEditMemberId(m.id);
    setAddMemberOpen(false);
  };

  const handleSaveMemberForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (memberForm.fullName.trim().length < 2) {
      notify("Full name must be at least 2 characters.");
      return;
    }
    if (memberForm.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(memberForm.email.trim())) {
      notify("Please enter a valid email address.");
      return;
    }
    if (!memberForm.email.trim() && memberForm.phone.trim().length < 8) {
      notify("Please provide an email address or a valid mobile number.");
      return;
    }
    if (
      memberForm.occupation.trim().length < 2 ||
      memberForm.organization.trim().length < 1 ||
      memberForm.designation.trim().length < 1
    ) {
      notify("Occupation, organization, and designation are required.");
      return;
    }

    const skills = memberForm.skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const commonPayload = {
      fullName: memberForm.fullName.trim(),
      email: memberForm.email.trim(),
      phone: memberForm.phone.trim(),
      gender: memberForm.gender,
      department: memberForm.department.trim() || "CSE",
      admissionYear: memberForm.admissionYear.trim() || "2018",
      passingYear: memberForm.passingYear.trim() || "2022",
      batchYear: memberForm.passingYear.trim() || "2022",
      degree: memberForm.degree.trim() || "B.Tech",
      qualification: memberForm.qualification.trim() || "B.Tech (ECA)",
      occupation: memberForm.occupation.trim(),
      organization: memberForm.organization.trim(),
      designation: memberForm.designation.trim(),
      professionGroup: memberForm.professionGroup,
      category: memberForm.category,
      address: memberForm.address.trim() || undefined,
      city: memberForm.city.trim() || "Jaipur",
      state: memberForm.state.trim() || "Rajasthan",
      linkedinUrl: memberForm.linkedinUrl.trim() || undefined,
      bloodGroup: memberForm.bloodGroup.trim() || undefined,
      bio: memberForm.bio.trim(),
      skills,
      mobileVerified: memberForm.mobileVerified,
      emailVerified: memberForm.emailVerified,
      isMentor: memberForm.isMentor,
      isBloodDonor: memberForm.isBloodDonor,
      privacyPublicDirectory: memberForm.privacyPublicDirectory,
    };

    setBusyKey("member-form");
    if (editMemberId) {
      const updatesPayload =
        activeRole === "Super Admin"
          ? { ...commonPayload, assignedAdminRole: memberForm.assignedAdminRole }
          : commonPayload;
      const res = await mutatePlatform("admin_edit_member", {
        actorName: actorName.trim() || activeRole,
        actorRole: activeRole,
        id: editMemberId,
        updates: updatesPayload,
      });
      if (res.ok) {
        notify(`Updated member ${editMemberId}`);
        setEditMemberId(null);
      }
    } else {
      const res = await mutatePlatform("admin_add_member", {
        actorName: actorName.trim() || activeRole,
        actorRole: activeRole,
        status: memberForm.status,
        college: "GT ECA Meena Educational & Welfare Association",
        ...commonPayload,
      });
      if (res.ok) {
        notify(`Added ${commonPayload.fullName} to Member CRM.`);
        setAddMemberOpen(false);
      }
    }
    setBusyKey(null);
  };

  const handleLifecycleAction = async (
    member: Member,
    operation: "approve" | "reject" | "suspend" | "block" | "deactivate" | "restore" | "delete",
    reason?: string
  ) => {
    setBusyKey(`lifecycle-${member.id}-${operation}`);
    const res = await mutatePlatform("admin_member_lifecycle", {
      actorName: actorName.trim() || activeRole,
      actorRole: activeRole,
      id: member.id,
      operation,
      reason,
    });
    if (res.ok) {
      notify(
        operation === "delete"
          ? `Permanently removed ${member.fullName} (${member.id}).`
          : `Member ${member.id} updated (${operation}).`
      );
      if (operation === "delete" && viewMemberId === member.id) {
        setViewMemberId(null);
      }
    }
    setBusyKey(null);
  };

  const handleExportCsv = () => {
    if (!rolePerms.canExport) {
      notify(`Role '${activeRole}' lacks Export permission.`);
      return;
    }
    const headers = [
      "ID",
      "Full Name",
      "Email",
      "Phone",
      "Department",
      "Admission Year",
      "Passing Year",
      "Degree",
      "Profession Group",
      "Occupation",
      "Organization",
      "Designation",
      "Category",
      "City",
      "State",
      "Status",
      "Mobile Verified",
      "Email Verified",
      "Joined Date",
    ];
    const rows = filteredMembers.map((m) =>
      [
        m.id,
        m.fullName,
        m.email,
        m.phone,
        m.department,
        m.admissionYear,
        m.passingYear || m.batchYear,
        m.degree,
        m.professionGroup,
        m.occupation,
        m.organization,
        m.designation,
        m.category,
        m.city,
        m.state,
        m.status,
        m.mobileVerified ? "Yes" : "No",
        m.emailVerified ? "Yes" : "No",
        m.joinedDate,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
    const csvContent = [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ecameena-members-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredMembers.length} member records to CSV.`);
  };

  const handleBulkImportSubmit = async () => {
    if (validImportRows.length === 0) {
      notify("No valid CSV rows to import.");
      return;
    }
    setBusyKey("bulk-import");
    const res = await mutatePlatform("admin_bulk_import", {
      actorName: actorName.trim() || activeRole,
      actorRole: activeRole,
      rows: validImportRows.map((r) => ({
        fullName: r.fullName,
        email: r.email,
        phone: r.phone,
        department: r.department,
        admissionYear: r.admissionYear,
        passingYear: r.passingYear,
        city: r.city,
        state: r.state,
        occupation: r.occupation,
        organization: r.organization,
        designation: r.designation,
      })),
    });
    if (res.ok && res.data) {
      const importedCount = Number(res.data.importedCount ?? 0);
      const skippedDuplicates = Number(res.data.skippedDuplicates ?? 0);
      setImportSummary({ importedCount, skippedDuplicates });
      notify(`Imported ${importedCount} members (${skippedDuplicates} duplicates skipped).`);
    }
    setBusyKey(null);
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const extAllowed = /\.(csv|txt)$/i.test(file.name);
    if (!extAllowed) {
      notify("Only .csv or .txt files are allowed.");
      e.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      notify("CSV upload exceeds 2 MB limit.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        if (reader.result.includes("\u0000")) {
          notify("Rejected file containing unsafe binary bytes.");
          return;
        }
        const cleaned = reader.result.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
        setCsvRawText(cleaned);
        setImportSummary(null);
      }
    };
    reader.readAsText(file);
  };

  // Permission Builder Handlers
  const handleToggleRolePermission = async (targetRole: string, perm: GranularPermission) => {
    const current =
      db.rolePermissions?.[targetRole] ??
      DEFAULT_GRANULAR_ROLE_PERMISSIONS[targetRole] ?? ["view"];
    const exists = current.includes(perm);
    const next = exists ? current.filter((p) => p !== perm) : [...current, perm];
    setBusyKey(`perm-${targetRole}-${perm}`);
    const res = await mutatePlatform("update_role_permissions", {
      actorName: actorName.trim() || activeRole,
      actorRole: activeRole,
      targetRole,
      permissions: next,
    });
    if (res.ok) {
      notify(`Updated '${targetRole}' permissions.`);
    }
    setBusyKey(null);
  };

  const handleCreateCustomRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newRoleName.trim();
    if (trimmed.length < 2) {
      notify("Role name must be at least 2 characters.");
      return;
    }
    if (allRoles.some((r) => r.toLowerCase() === trimmed.toLowerCase())) {
      notify(`Role '${trimmed}' already exists.`);
      return;
    }
    setBusyKey("create-role");
    const res = await mutatePlatform("update_role_permissions", {
      actorName: actorName.trim() || activeRole,
      actorRole: activeRole,
      targetRole: trimmed,
      permissions: ["view", "add", "edit"],
    });
    if (res.ok) {
      notify(`Created custom role '${trimmed}' with default View/Add/Edit permissions.`);
      setNewRoleName("");
    }
    setBusyKey(null);
  };

  // Admin Update Helper (Scholarships, Welfare, Events, Jobs)
  const handleAdminEntityUpdate = async (
    entity: "scholarship_app" | "welfare" | "opportunity" | "event",
    id: string,
    status: string
  ) => {
    setBusyKey(`${entity}-${id}`);
    const res = await mutatePlatform("admin_update", {
      actorRole: activeRole,
      actorName: actorName.trim() || activeRole,
      entity,
      id,
      status,
    });
    if (res.ok) {
      notify(`Updated ${id} -> ${status}`);
    }
    setBusyKey(null);
  };

  // Finance Add Expense Handler
  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(expenseAmount);
    if (expenseTitle.trim().length < 3) {
      notify("Expense title must be at least 3 characters.");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount < 100) {
      notify("Expense amount must be at least ₹100.");
      return;
    }
    if (expenseVendor.trim().length < 2) {
      notify("Beneficiary / Vendor name is required.");
      return;
    }
    setBusyKey("add-expense");
    const res = await mutatePlatform("add_expense", {
      actorName: actorName.trim() || activeRole,
      actorRole: activeRole,
      title: expenseTitle.trim(),
      fund: expenseFund,
      amountInr: numericAmount,
      beneficiaryOrVendor: expenseVendor.trim(),
    });
    if (res.ok) {
      notify(`Recorded expense voucher of ${formatInr(numericAmount)} under ${expenseFund}.`);
      setExpenseTitle("");
      setExpenseAmount("");
      setExpenseVendor("");
    }
    setBusyKey(null);
  };

  // Content Submit News/Announcement Handler
  const handlePublishNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newsTitle.trim().length < 4) {
      notify("Headline must be at least 4 characters.");
      return;
    }
    if (newsSummary.trim().length < 10) {
      notify("Summary must be at least 10 characters.");
      return;
    }
    setBusyKey("publish-news");
    const res = await mutatePlatform("submit_achievement", {
      title: newsTitle.trim(),
      category: newsCategory,
      author: actorName.trim() || activeRole,
      summary: newsSummary.trim(),
    });
    if (res.ok) {
      notify("Published update to News & Achievements.");
      setNewsTitle("");
      setNewsSummary("");
    }
    setBusyKey(null);
  };

  // Notification & Complaint Handlers
  const handleMarkNotificationRead = async (id: string) => {
    setBusyKey(`notif-${id}`);
    await mutatePlatform("mark_notification_read", { id });
    setBusyKey(null);
  };

  const handleResolveComplaint = async (id: string, status: "In Review" | "Resolved") => {
    setBusyKey(`complaint-${id}`);
    const res = await mutatePlatform("resolve_complaint", {
      actorName: actorName.trim() || activeRole,
      actorRole: activeRole,
      id,
      status,
      resolutionNote: complaintNotes[id]?.trim() || undefined,
    });
    if (res.ok) {
      notify(`Complaint ${id} marked ${status}.`);
    }
    setBusyKey(null);
  };

  const panelTabs = useMemo(() => getPanelTabs(activePanel), [activePanel]);

  const adminNotifications = useMemo(
    () => db.notifications.filter((n) => n.recipientTarget === "Admin"),
    [db.notifications]
  );

  const totalCollected = useMemo(
    () => db.fundSummaries.reduce((sum, f) => sum + f.collectedInr, 0),
    [db.fundSummaries]
  );
  const totalUtilized = useMemo(
    () => db.fundSummaries.reduce((sum, f) => sum + f.utilizedInr, 0),
    [db.fundSummaries]
  );

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (loginName.trim().length < 2) {
      setLoginError("Please enter officer name (minimum 2 characters).");
      return;
    }
    if (!loginPasscode.trim()) {
      setLoginError("Please enter the Officer Passcode.");
      return;
    }
    setIsLoggingIn(true);
    const res = await loginAdmin(
      loginRole,
      loginName.trim(),
      loginPasscode.trim(),
      loginMfaCode.trim() || undefined
    );
    setIsLoggingIn(false);
    if (!res.ok) {
      setLoginError(res.error || "Authentication failed.");
      return;
    }
    setLoginPasscode("");
    setLoginMfaCode("");
    const targetPanel = getDefaultPanelForRole(loginRole);
    setActivePanel(targetPanel);
    setActiveTab(getPreferredTabForRole(loginRole));
    notify(`Signed in securely as ${loginName.trim()} (${loginRole}).`);
  };

  const handleGoogleAdminSignIn = async () => {
    setLoginError(null);
    setIsGoogleLoggingIn(true);
    const res = await loginWithGoogle("admin");
    setIsGoogleLoggingIn(false);
    if (!res.ok) {
      setLoginError(res.error || "Google account is not authorized for Admin ERP access.");
      return;
    }
    if (res.session?.kind === "admin") {
      setActiveRole(res.session.role);
      setActorName(res.session.actorName);
      setActivePanel(getDefaultPanelForRole(res.session.role));
      setActiveTab(getPreferredTabForRole(res.session.role));
      notify(`Signed in via Google OAuth as ${res.session.actorName} (${res.session.role}).`);
    }
  };

  const firebaseConfigured = isFirebaseConfigured();

  if (!sessionLoaded) {
    return (
      <div className="min-h-screen bg-ivory-soft text-navy flex items-center justify-center p-4">
        <div className="bg-ivory border border-gold/50 rounded-2xl px-6 py-5 shadow-md flex items-center gap-3 text-sm font-semibold text-navy">
          <RefreshCw className="w-4 h-4 text-gold-deep animate-spin" />
          <span>Verifying Admin Governance Session...</span>
        </div>
      </div>
    );
  }

  if (sessionLoaded && session?.kind !== "admin") {
    return (
      <div className="min-h-screen bg-ivory-soft text-navy py-12 px-4">
        <div className="max-w-xl mx-auto card-ivory rounded-2xl border-2 border-gold shadow-xl overflow-hidden">
          <div className="bg-navy text-ivory p-6 border-b-4 border-gold">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
              <Lock className="w-3.5 h-3.5" />
              Protected Governance Console
            </span>
            <h1 className="font-editorial text-2xl font-bold mt-2">
              Admin ERP Officer Sign-In
            </h1>
            <p className="text-xs text-ivory/80 mt-1.5 leading-relaxed">
              Server-verified HMAC session authentication protects member CRM records, approvals, financial vouchers, and audit logs.
            </p>
          </div>

          <div className="p-6 space-y-5 bg-ivory">
            {loginError && (
              <div className="rounded-lg border border-gold bg-gold/15 px-3.5 py-2.5 text-xs font-medium text-navy">
                {loginError}
              </div>
            )}

            {/* Google OAuth Sign-In for Authorized Committee Gmail */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isGoogleLoggingIn || isLoggingIn || !firebaseConfigured}
                onClick={() => void handleGoogleAdminSignIn()}
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-lg bg-navy text-ivory text-sm font-bold border border-gold/60 hover:bg-navy-deep disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-gold shrink-0" />
                <span>
                  {isGoogleLoggingIn
                    ? "Verifying Authorized Gmail..."
                    : "Sign In with Google (Authorized Gmail)"}
                </span>
              </button>

              {!firebaseConfigured ? (
                <p className="text-[11px] text-navy/80 bg-ivory-soft border border-navy/15 rounded-lg px-3 py-2 leading-relaxed">
                  Firebase Google OAuth is not configured on this environment (missing{" "}
                  <code className="font-mono">NEXT_PUBLIC_FIREBASE_*</code> keys). Configure Firebase in{" "}
                  <code className="font-mono">.env.local</code> or use the Officer Passcode below.
                </p>
              ) : (
                <p className="text-[11px] text-navy/70 text-center">
                  Authorized for Super Admin and Approved members assigned an Admin Role in CRM.
                </p>
              )}
            </div>

            {/* Clean Divider */}
            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-navy/15" />
              <span className="shrink-0 mx-3 text-[11px] font-bold uppercase tracking-wider text-navy/60">
                or sign in with Officer Passcode
              </span>
              <div className="flex-grow border-t border-navy/15" />
            </div>

            {/* Officer Role + Passcode (+ optional MFA) Form */}
            <form onSubmit={handleAdminSignIn} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">
                  Committee / Officer Role
                </label>
                <select
                  value={loginRole}
                  onChange={(e) => {
                    const role = e.target.value;
                    setLoginRole(role);
                    setLoginName(ROLE_DEFAULT_ACTORS[role] || `${role} Officer`);
                  }}
                  className="w-full rounded-lg border border-navy/25 bg-ivory px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                >
                  {allRoles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">
                  Officer Display Name
                </label>
                <input
                  type="text"
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  required
                  className="w-full rounded-lg border border-navy/25 bg-ivory px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">
                  Officer Passcode
                </label>
                <input
                  type="password"
                  value={loginPasscode}
                  onChange={(e) => setLoginPasscode(e.target.value)}
                  placeholder="Enter Officer Passcode"
                  required
                  className="w-full rounded-lg border border-navy/25 bg-ivory px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                />
                <p className="text-[11px] text-navy/65 mt-1.5">
                  Server-enforced via <code className="font-mono">ADMIN_PASSCODE</code> or <code className="font-mono">ADMIN_PASSCODE_HASH</code>.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">
                  Officer MFA Code <span className="text-navy/55 font-normal">(required if ADMIN_MFA_CODE is set)</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={loginMfaCode}
                  onChange={(e) => setLoginMfaCode(e.target.value)}
                  placeholder="Optional 6-digit MFA code"
                  className="w-full rounded-lg border border-navy/25 bg-ivory px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                />
              </div>
              <button
                type="submit"
                disabled={isLoggingIn || isGoogleLoggingIn}
                className="w-full btn-navy py-2.5 rounded-lg text-sm cursor-pointer disabled:opacity-60"
              >
                {isLoggingIn ? "Verifying Credentials..." : "Sign In to Admin ERP"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const isSuperAdminSession = session?.kind === "admin" && session.role === "Super Admin";

  return (
    <div className="min-h-screen bg-ivory-soft text-navy">
      {/* Top Institutional Command Header */}
      <header className="bg-navy text-ivory border-b border-gold/40 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-gold">
                <ShieldCheck className="w-4 h-4" />
                <span>ECA Meena Association · Centralized CRM &amp; Governance</span>
                {!isLoaded && <span className="text-ivory/70">· Syncing...</span>}
              </div>
              <h1 className="font-editorial text-xl sm:text-2xl font-bold text-ivory mt-0.5">
                Admin Governance &amp; CRM Console
              </h1>
            </div>

            {/* Signed-In Officer Identity, Super Admin Preview Dropdown & Actions */}
            <div className="flex flex-wrap items-center gap-2.5 bg-navy-deep border border-gold/40 rounded-xl p-2.5">
              <div className="flex flex-col px-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gold">
                  Signed-In Officer
                </span>
                <span className="text-xs font-semibold text-ivory mt-0.5">{actorName}</span>
              </div>

              <div className="flex flex-col border-l border-ivory/15 pl-2.5 pr-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gold">
                  Verified Role
                </span>
                <span className="mt-0.5 inline-flex items-center px-2 py-0.5 rounded bg-gold/20 border border-gold/60 text-[11px] font-bold text-gold">
                  {session?.kind === "admin" ? session.role : activeRole}
                </span>
              </div>

              {isSuperAdminSession && (
                <div className="flex flex-col border-l border-ivory/15 pl-2.5">
                  <label
                    htmlFor="super-admin-role-preview"
                    className="text-[10px] font-bold uppercase tracking-wider text-gold"
                  >
                    Preview Role
                  </label>
                  <select
                    id="super-admin-role-preview"
                    value={activeRole}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      setActiveRole(nextRole);
                      setActivePanel(getDefaultPanelForRole(nextRole));
                      setActiveTab(getPreferredTabForRole(nextRole));
                    }}
                    className="mt-0.5 bg-navy text-ivory text-xs font-semibold rounded-md border border-ivory/25 px-2 py-1 focus:outline-none focus:border-gold"
                  >
                    {allRoles.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <Link
                href="/portal/member"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-ivory/25 text-xs font-semibold text-ivory hover:border-gold hover:text-gold transition-colors"
              >
                <span>Member Portal</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ivory/25 text-xs font-semibold text-ivory hover:border-gold hover:text-gold transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>

              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold text-navy text-xs font-bold hover:bg-gold-deep transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          {/* Granular Capability Strip */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] pt-1 border-t border-ivory/10">
            <span className="text-ivory/70 font-semibold mr-1">
              {isSuperAdminSession && activeRole !== "Super Admin"
                ? `Previewing "${activeRole}" Permissions:`
                : "Active Permissions:"}
            </span>
            {ALL_GRANULAR_PERMISSIONS.map((perm) => {
              const granted = hasGranularPermission(db.rolePermissions, activeRole, perm.key);
              return (
                <span
                  key={perm.key}
                  className={`px-2 py-0.5 rounded border font-medium ${
                    granted
                      ? "bg-gold/20 text-gold border-gold/60"
                      : "bg-navy-deep text-ivory/45 border-ivory/15"
                  }`}
                >
                  {granted ? "✓ " : "— "}
                  {perm.label}
                </span>
              );
            })}
          </div>
        </div>
      </header>

      {/* Clean 4-Panel Switcher */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => handlePanelSelect("super_admin")}
            className={`text-left rounded-xl p-3.5 border transition-colors cursor-pointer ${
              activePanel === "super_admin"
                ? "bg-navy text-ivory border-gold shadow-sm"
                : "bg-ivory text-navy border-navy/15 hover:border-navy/40"
            }`}
          >
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span className={activePanel === "super_admin" ? "text-gold" : "text-gold-deep"}>
                01. Super Admin
              </span>
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <p className="text-xs font-bold mt-1">Super Admin Panel</p>
            <p className={`text-[11px] mt-0.5 ${activePanel === "super_admin" ? "text-ivory/75" : "text-navy/65"}`}>
              CRM, RBAC, Finance, Logs
            </p>
          </button>

          <button
            type="button"
            onClick={() => handlePanelSelect("association_management")}
            className={`text-left rounded-xl p-3.5 border transition-colors cursor-pointer ${
              activePanel === "association_management"
                ? "bg-navy text-ivory border-gold shadow-sm"
                : "bg-ivory text-navy border-navy/15 hover:border-navy/40"
            }`}
          >
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span className={activePanel === "association_management" ? "text-gold" : "text-gold-deep"}>
                02. Association Management
              </span>
              <Users className="w-3.5 h-3.5" />
            </div>
            <p className="text-xs font-bold mt-1">Association Management</p>
            <p
              className={`text-[11px] mt-0.5 ${
                activePanel === "association_management" ? "text-ivory/75" : "text-navy/65"
              }`}
            >
              Approvals, Grants, Welfare
            </p>
          </button>

          <button
            type="button"
            onClick={() => handlePanelSelect("finance_treasurer")}
            className={`text-left rounded-xl p-3.5 border transition-colors cursor-pointer ${
              activePanel === "finance_treasurer"
                ? "bg-navy text-ivory border-gold shadow-sm"
                : "bg-ivory text-navy border-navy/15 hover:border-navy/40"
            }`}
          >
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span className={activePanel === "finance_treasurer" ? "text-gold" : "text-gold-deep"}>
                05. Finance / Treasurer
              </span>
              <Wallet className="w-3.5 h-3.5" />
            </div>
            <p className="text-xs font-bold mt-1">Finance / Treasurer</p>
            <p className={`text-[11px] mt-0.5 ${activePanel === "finance_treasurer" ? "text-ivory/75" : "text-navy/65"}`}>
              Donations, Vouchers, Audit
            </p>
          </button>

          <button
            type="button"
            onClick={() => handlePanelSelect("content_management")}
            className={`text-left rounded-xl p-3.5 border transition-colors cursor-pointer ${
              activePanel === "content_management"
                ? "bg-navy text-ivory border-gold shadow-sm"
                : "bg-ivory text-navy border-navy/15 hover:border-navy/40"
            }`}
          >
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span className={activePanel === "content_management" ? "text-gold" : "text-gold-deep"}>
                06. Content Management
              </span>
              <Newspaper className="w-3.5 h-3.5" />
            </div>
            <p className="text-xs font-bold mt-1">Content Management</p>
            <p
              className={`text-[11px] mt-0.5 ${
                activePanel === "content_management" ? "text-ivory/75" : "text-navy/65"
              }`}
            >
              News, Events, Jobs Board
            </p>
          </button>
        </div>

        {/* Sub-Navigation Tabs inside Active Panel */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-b border-navy/15 pb-3">
          {panelTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const badgeCount =
              tab.id === "notifications"
                ? unreadAdminNotifications + openComplaintsCount
                : tab.id === "members"
                ? crmKpis.pending
                : 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  isActive
                    ? "bg-navy text-ivory border-navy"
                    : "bg-ivory text-navy border-navy/15 hover:border-navy/40"
                }`}
              >
                <span>{tab.label}</span>
                {badgeCount > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                      isActive ? "bg-gold text-navy" : "bg-gold/20 text-navy"
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* ==================== 1. MEMBER CRM TAB ==================== */}
        {activeTab === "members" && (
          <div className="space-y-4">
            {!rolePerms.canView ? (
              <RbacLockNotice activeRole={activeRole} requiredPermission="view" moduleTitle="Member CRM" />
            ) : (
              <>
                {/* KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-ivory border border-navy/15 rounded-xl p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-navy/60">Total Members</p>
                    <p className="text-2xl font-bold text-navy mt-1">{crmKpis.total}</p>
                    <p className="text-[11px] text-navy/65 mt-0.5">Centralized Alumni &amp; Student Registry</p>
                  </div>
                  <div className="bg-ivory border border-navy/15 rounded-xl p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-navy/60">Approved</p>
                    <p className="text-2xl font-bold text-navy mt-1">{crmKpis.approved}</p>
                    <p className="text-[11px] text-gold-deep font-semibold mt-0.5">Active Digital ID Holders</p>
                  </div>
                  <div className="bg-ivory border border-gold/50 rounded-xl p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gold-deep">Pending Review</p>
                    <p className="text-2xl font-bold text-navy mt-1">{crmKpis.pending}</p>
                    <p className="text-[11px] text-navy/65 mt-0.5">Awaiting Verification</p>
                  </div>
                  <div className="bg-ivory border border-navy/15 rounded-xl p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-navy/60">Inactive</p>
                    <p className="text-2xl font-bold text-navy mt-1">{crmKpis.inactive}</p>
                    <p className="text-[11px] text-navy/65 mt-0.5">Suspended / Blocked / Rejected</p>
                  </div>
                </div>

                {/* Department-wise & Batch-wise Quick Report Strip */}
                <div className="bg-ivory border border-navy/15 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-navy">
                      <BarChart3 className="w-4 h-4 text-gold-deep" />
                      <span>Quick Report Strip · Department &amp; Passing Batch Distribution</span>
                    </div>
                    {hasActiveCrmFilters && (
                      <button
                        type="button"
                        onClick={resetCrmFilters}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold-deep hover:text-navy"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Reset All Filters
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-bold text-navy/70 mr-1">Departments:</span>
                    {departmentCounts.map(([dept, count]) => {
                      const active = filterDepartment === dept;
                      return (
                        <button
                          key={dept}
                          type="button"
                          onClick={() => {
                            setFilterDepartment(active ? "All" : dept);
                            setCurrentPage(1);
                          }}
                          className={`px-2 py-0.5 rounded border font-semibold transition-colors ${
                            active
                              ? "bg-navy text-ivory border-navy"
                              : "bg-ivory-soft text-navy border-navy/15 hover:border-gold"
                          }`}
                        >
                          {dept}: {count}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-bold text-navy/70 mr-1">Passing Batches:</span>
                    {passingYearCounts.map(([yr, count]) => {
                      const active = filterPassingYear === yr;
                      return (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => {
                            setFilterPassingYear(active ? "All" : yr);
                            setCurrentPage(1);
                          }}
                          className={`px-2 py-0.5 rounded border font-semibold transition-colors ${
                            active
                              ? "bg-navy text-ivory border-navy"
                              : "bg-ivory-soft text-navy border-navy/15 hover:border-gold"
                          }`}
                        >
                          {yr}: {count}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* CRM Toolbar: Action Buttons + Multi-Criteria Filters */}
                <div className="bg-ivory border border-navy/15 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-navy/50 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setCurrentPage(1);
                        }}
                        placeholder="Search by Name, Email, Member ID, or Phone..."
                        className="w-full pl-9 pr-3 py-2 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy placeholder:text-navy/45 focus:outline-none focus:border-navy"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!rolePerms.crmCanAdd}
                        onClick={openAddMemberModal}
                        title={
                          rolePerms.crmCanAdd
                            ? "Add new member"
                            : `Role '${activeRole}' requires manage_members + add permission`
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-navy text-ivory hover:bg-navy-deep disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        <UserPlus className="w-3.5 h-3.5 text-gold" />
                        Add Member
                      </button>

                      <button
                        type="button"
                        disabled={!rolePerms.crmCanAdd}
                        onClick={() => {
                          setImportSummary(null);
                          setImportModalOpen(true);
                        }}
                        title={
                          rolePerms.crmCanAdd
                            ? "Import CSV / Excel rows"
                            : `Role '${activeRole}' requires manage_members + add permission`
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-navy/25 bg-ivory text-navy hover:bg-ivory-soft disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Import CSV / Excel
                      </button>

                      <button
                        type="button"
                        disabled={!rolePerms.canExport || filteredMembers.length === 0}
                        onClick={handleExportCsv}
                        title={
                          rolePerms.canExport
                            ? "Download filtered members CSV"
                            : `Role '${activeRole}' lacks export permission`
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-gold text-navy hover:bg-gold-deep disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV ({filteredMembers.length})
                      </button>
                    </div>
                  </div>

                  {/* CRM Dropdown Filters */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-1">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-navy/60 mb-0.5">Department</label>
                      <select
                        value={filterDepartment}
                        onChange={(e) => {
                          setFilterDepartment(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full px-2 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                      >
                        <option value="All">All Depts</option>
                        {filterOptions.departments.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-navy/60 mb-0.5">
                        Admission Yr
                      </label>
                      <select
                        value={filterAdmissionYear}
                        onChange={(e) => {
                          setFilterAdmissionYear(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full px-2 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                      >
                        <option value="All">All Years</option>
                        {filterOptions.admissionYears.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-navy/60 mb-0.5">Passing Yr</label>
                      <select
                        value={filterPassingYear}
                        onChange={(e) => {
                          setFilterPassingYear(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full px-2 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                      >
                        <option value="All">All Batches</option>
                        {filterOptions.passingYears.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-navy/60 mb-0.5">City</label>
                      <select
                        value={filterCity}
                        onChange={(e) => {
                          setFilterCity(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full px-2 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                      >
                        <option value="All">All Cities</option>
                        {filterOptions.cities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-navy/60 mb-0.5">State</label>
                      <select
                        value={filterState}
                        onChange={(e) => {
                          setFilterState(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full px-2 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                      >
                        <option value="All">All States</option>
                        {filterOptions.states.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-navy/60 mb-0.5">Profession</label>
                      <select
                        value={filterProfessionGroup}
                        onChange={(e) => {
                          setFilterProfessionGroup(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full px-2 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                      >
                        <option value="All">All Professions</option>
                        {PROFESSION_GROUPS.map((pg) => (
                          <option key={pg} value={pg}>
                            {pg}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-navy/60 mb-0.5">Status</label>
                      <select
                        value={filterStatus}
                        onChange={(e) => {
                          setFilterStatus(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full px-2 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                      >
                        <option value="All">All Statuses</option>
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                        <option value="Suspended">Suspended</option>
                        <option value="Blocked">Blocked</option>
                        <option value="Deactivated">Deactivated</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-navy/60 mb-0.5">
                        Verification
                      </label>
                      <select
                        value={filterVerification}
                        onChange={(e) => {
                          setFilterVerification(e.target.value as "All" | "Verified" | "Unverified");
                          setCurrentPage(1);
                        }}
                        className="w-full px-2 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                      >
                        <option value="All">All</option>
                        <option value="Verified">Verified (Email &amp; Mobile)</option>
                        <option value="Unverified">Unverified</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Action Needed: Pending Approvals Quick-Review Card */}
                {pendingMembers.length > 0 && (
                  <div className="bg-ivory border-2 border-gold/70 rounded-xl overflow-hidden shadow-sm">
                    <div className="bg-navy text-ivory px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-gold/40">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-gold shrink-0" />
                        <h2 className="text-xs sm:text-sm font-bold text-ivory">
                          Action Needed: Pending Approvals ({pendingMembers.length})
                        </h2>
                      </div>
                      <span className="text-[11px] text-ivory/80">
                        Verify department, batch &amp; email before issuing Digital ID
                      </span>
                    </div>
                    <div className="divide-y divide-navy/10">
                      {pendingMembers.map((pm) => (
                        <div
                          key={pm.id}
                          className="px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-gold/5 hover:bg-gold/10 transition-colors"
                        >
                          <div className="space-y-0.5 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-navy">{pm.fullName}</span>
                              <span className="px-1.5 py-0.5 rounded bg-ivory-soft border border-navy/20 text-[10px] font-semibold text-navy">
                                {pm.id}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-gold/20 border border-gold/50 text-[10px] font-bold text-navy">
                                {pm.category}
                              </span>
                            </div>
                            <div className="text-[11px] text-navy/80">
                              <strong>{pm.department}</strong> ({pm.degree}) · Batch {pm.admissionYear}–
                              {pm.passingYear || pm.batchYear} · {pm.city}, {pm.state}
                            </div>
                            <div className="text-[11px] text-navy/70">
                              {pm.email || "No email"} · {pm.phone || "No phone"}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setViewMemberId(pm.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-navy/25 bg-ivory text-[11px] font-semibold text-navy hover:bg-ivory-soft transition-colors cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              Review
                            </button>

                            {rolePerms.crmCanApprove && (
                              <button
                                type="button"
                                disabled={busyKey === `lifecycle-${pm.id}-approve`}
                                onClick={() => handleLifecycleAction(pm, "approve")}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy text-ivory text-[11px] font-bold hover:bg-navy-deep disabled:opacity-50 transition-colors cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5 text-gold" />
                                Approve
                              </button>
                            )}

                            {rolePerms.crmCanReject && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectTarget(pm);
                                  setRejectReason("");
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gold bg-gold/15 text-navy text-[11px] font-semibold hover:bg-gold/30 transition-colors cursor-pointer"
                              >
                                Reject
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Members Compact Data Table */}
                {filteredMembers.length === 0 ? (
                  <EmptyState
                    title="No matching member records found"
                    description="Adjust your search query or clear active CRM filters to view all registered alumni and students."
                    actionLabel="Clear CRM Filters"
                    onAction={resetCrmFilters}
                  />
                ) : (
                  <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-ivory-soft border-b border-navy/15 text-[11px] font-bold uppercase tracking-wider text-navy/75">
                            <th className="py-2.5 px-3">Member &amp; ID</th>
                            <th className="py-2.5 px-3">Batch &amp; Dept</th>
                            <th className="py-2.5 px-3">Profession &amp; Location</th>
                            <th className="py-2.5 px-3">Verification</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3 text-right">CRM Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-navy/10 text-xs">
                          {paginatedMembers.map((member) => {
                            const isVerified = member.mobileVerified && member.emailVerified;
                            const isInactive = ["Suspended", "Blocked", "Deactivated", "Rejected"].includes(
                              member.status
                            );
                            return (
                              <tr key={member.id} className="hover:bg-ivory-soft/60 transition-colors">
                                <td className="py-2.5 px-3 align-top">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-bold text-navy">{member.fullName}</span>
                                    {member.assignedAdminRole && (
                                      <span className="px-1.5 py-0.5 rounded bg-navy text-gold border border-gold/60 text-[10px] font-bold">
                                        {member.assignedAdminRole}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-navy/65">
                                    {member.id} · {member.category}
                                  </div>
                                  <div className="text-[11px] text-navy/65">
                                    {member.email} · {member.phone}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 align-top">
                                  <div className="font-semibold text-navy">
                                    {member.department} ({member.degree})
                                  </div>
                                  <div className="text-[11px] text-navy/65">
                                    Adm: {member.admissionYear} · Pass: {member.passingYear || member.batchYear}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 align-top">
                                  <div className="font-semibold text-navy">{member.designation}</div>
                                  <div className="text-[11px] text-navy/65">
                                    {member.organization} ({member.professionGroup})
                                  </div>
                                  <div className="text-[11px] text-navy/65">
                                    {member.city}, {member.state}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 align-top">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                                      isVerified
                                        ? "bg-gold/20 text-navy border-gold/60"
                                        : "bg-ivory-soft text-navy/70 border-navy/20"
                                    }`}
                                  >
                                    {isVerified ? "Verified" : "Partial / Unverified"}
                                  </span>
                                  <div className="text-[10px] text-navy/60 mt-1">
                                    M:{member.mobileVerified ? "✓" : "—"} · E:{member.emailVerified ? "✓" : "—"}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 align-top">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeClass(
                                      member.status
                                    )}`}
                                  >
                                    {member.status}
                                  </span>
                                  {member.rejectionReason && (
                                    <p className="text-[10px] text-navy/70 mt-1 max-w-[140px] truncate" title={member.rejectionReason}>
                                      {member.rejectionReason}
                                    </p>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 align-top text-right">
                                  <div className="flex flex-wrap items-center justify-end gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setViewMemberId(member.id)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-navy/20 bg-ivory text-[11px] font-semibold text-navy hover:bg-navy hover:text-ivory transition-colors"
                                      title="View complete dossier & history"
                                    >
                                      <Eye className="w-3 h-3" />
                                      View
                                    </button>

                                    {rolePerms.crmCanEdit && (
                                      <button
                                        type="button"
                                        onClick={() => openEditMemberModal(member)}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-navy/20 bg-ivory text-[11px] font-semibold text-navy hover:bg-ivory-soft transition-colors"
                                        title="Edit member"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                        Edit
                                      </button>
                                    )}

                                    {member.status === "Pending" && rolePerms.crmCanApprove && (
                                      <button
                                        type="button"
                                        disabled={busyKey === `lifecycle-${member.id}-approve`}
                                        onClick={() => handleLifecycleAction(member, "approve")}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-navy text-ivory text-[11px] font-semibold hover:bg-navy-deep transition-colors"
                                      >
                                        <Check className="w-3 h-3 text-gold" />
                                        Approve
                                      </button>
                                    )}

                                    {member.status === "Pending" && rolePerms.crmCanReject && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setRejectTarget(member);
                                          setRejectReason("");
                                        }}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-navy/30 bg-ivory-soft text-navy text-[11px] font-semibold hover:bg-navy/10 transition-colors"
                                      >
                                        Reject
                                      </button>
                                    )}

                                    {isInactive && rolePerms.crmCanApprove && (
                                      <button
                                        type="button"
                                        disabled={busyKey === `lifecycle-${member.id}-restore`}
                                        onClick={() => handleLifecycleAction(member, "restore")}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-gold text-navy text-[11px] font-semibold hover:bg-gold-deep transition-colors"
                                      >
                                        Restore
                                      </button>
                                    )}

                                    {member.status === "Approved" && rolePerms.crmCanEdit && (
                                      <select
                                        aria-label={`Lifecycle actions for ${member.fullName}`}
                                        defaultValue=""
                                        onChange={(e) => {
                                          const op = e.target.value as "suspend" | "block" | "deactivate" | "";
                                          if (op) {
                                            handleLifecycleAction(member, op);
                                            e.target.value = "";
                                          }
                                        }}
                                        className="px-1.5 py-1 rounded border border-navy/20 bg-ivory-soft text-[11px] font-semibold text-navy"
                                      >
                                        <option value="" disabled>
                                          Manage...
                                        </option>
                                        <option value="suspend">Suspend</option>
                                        <option value="block">Block</option>
                                        <option value="deactivate">Deactivate</option>
                                      </select>
                                    )}

                                    {rolePerms.crmCanDelete && (
                                      <button
                                        type="button"
                                        onClick={() => setDeleteTarget(member)}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-navy/30 bg-ivory text-navy text-[11px] font-semibold hover:bg-navy-deep hover:text-gold transition-colors"
                                        title="Permanently delete member"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        Delete
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination Bar */}
                    <div className="bg-ivory-soft border-t border-navy/15 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                      <span className="text-navy/75">
                        Showing{" "}
                        <strong>
                          {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredMembers.length)}
                        </strong>{" "}
                        of <strong>{filteredMembers.length}</strong> filtered members
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-navy/20 bg-ivory text-navy font-semibold disabled:opacity-40 hover:bg-navy hover:text-ivory transition-colors"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          Previous
                        </button>
                        <span className="px-2.5 py-1 font-semibold text-navy">
                          Page {safePage} of {totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-navy/20 bg-ivory text-navy font-semibold disabled:opacity-40 hover:bg-navy hover:text-ivory transition-colors"
                        >
                          Next
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ==================== 2. CUSTOM ROLE & PERMISSION BUILDER TAB ==================== */}
        {activeTab === "permissions" && (
          <div className="space-y-4">
            {!(rolePerms.canManageSettings && rolePerms.modSettings) ? (
              <RbacLockNotice
                activeRole={activeRole}
                requiredPermission="manage_settings"
                moduleTitle="Custom Role & Permission Builder"
              />
            ) : (
              <>
                <div className="bg-ivory border border-navy/15 rounded-xl p-4 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-navy flex items-center gap-2">
                      <Settings className="w-4 h-4 text-gold-deep" />
                      Custom Admin Role &amp; Granular Permission Matrix
                    </h2>
                    <p className="text-xs text-navy/70 mt-0.5">
                      Toggle granular capabilities across all system and custom officer roles. Changes persist
                      immediately to the RBAC store and are recorded in the Audit Log.
                    </p>
                  </div>

                  <form onSubmit={handleCreateCustomRole} className="flex items-end gap-2">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">
                        Create Custom Admin Role
                      </label>
                      <input
                        type="text"
                        value={newRoleName}
                        onChange={(e) => setNewRoleName(e.target.value)}
                        placeholder="e.g. Chapter Coordinator"
                        className="px-3 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy w-52 focus:outline-none focus:border-navy"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busyKey === "create-role"}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy text-ivory text-xs font-semibold hover:bg-navy-deep transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 text-gold" />
                      Add Role
                    </button>
                  </form>
                </div>

                <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-ivory-soft border-b border-navy/15 text-[11px] font-bold uppercase tracking-wider text-navy/75">
                          <th className="py-2.5 px-3">Role Name</th>
                          {ALL_GRANULAR_PERMISSIONS.map((p) => (
                            <th key={p.key} className="py-2.5 px-2 text-center">
                              {p.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-navy/10 text-xs">
                        {allRoles.map((roleName) => {
                          const perms =
                            db.rolePermissions?.[roleName] ??
                            DEFAULT_GRANULAR_ROLE_PERMISSIONS[roleName] ?? ["view"];
                          const isCustom = !ALL_ADMIN_ROLES.includes(roleName);
                          return (
                            <tr key={roleName} className="hover:bg-ivory-soft/60">
                              <td className="py-2.5 px-3 font-semibold text-navy">
                                <div className="flex items-center gap-2">
                                  <span>{roleName}</span>
                                  {isCustom && (
                                    <span className="px-1.5 py-0.5 rounded bg-gold/20 border border-gold/50 text-[10px] font-bold text-navy">
                                      Custom
                                    </span>
                                  )}
                                </div>
                              </td>
                              {ALL_GRANULAR_PERMISSIONS.map((p) => {
                                const checked = perms.includes(p.key);
                                const isSelfSuperLock = roleName === "Super Admin" && p.key === "manage_settings";
                                return (
                                  <td key={p.key} className="py-2.5 px-2 text-center">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      disabled={isSelfSuperLock || busyKey === `perm-${roleName}-${p.key}`}
                                      onChange={() => handleToggleRolePermission(roleName, p.key)}
                                      aria-label={`${roleName} ${p.label}`}
                                      className="h-4 w-4 accent-navy rounded border-navy/30 cursor-pointer disabled:opacity-50"
                                    />
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ==================== 3. SCHOLARSHIPS TAB ==================== */}
        {activeTab === "scholarships" && (
          <div className="space-y-4">
            {!rolePerms.modScholarships ? (
              <RbacLockNotice
                activeRole={activeRole}
                requiredPermission="manage_scholarships"
                moduleTitle="Scholarships & Grants"
              />
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {db.scholarships.map((sch) => (
                    <div key={sch.id} className="bg-ivory border border-navy/15 rounded-xl p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gold-deep">
                          {sch.category}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeClass(sch.status)}`}>
                          {sch.status}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-navy">{sch.title}</h3>
                      <p className="text-xs text-navy/70">
                        Grant: <strong>{formatInr(sch.amountInr)}</strong> · Seats: {sch.seatsAvailable} · Min:{" "}
                        {sch.minPercentage}%
                      </p>
                      <p className="text-[11px] text-navy/60">Deadline: {sch.deadline}</p>
                    </div>
                  ))}
                </div>

                {db.scholarshipApplications.length === 0 ? (
                  <EmptyState
                    title="No scholarship applications submitted"
                    description="Student scholarship applications will appear here for committee verification and disbursement."
                  />
                ) : (
                  <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
                    <div className="px-4 py-3 bg-ivory-soft border-b border-navy/15 flex items-center justify-between">
                      <h2 className="text-sm font-bold text-navy flex items-center gap-2">
                        <Award className="w-4 h-4 text-gold-deep" />
                        Scholarship Applications Queue ({db.scholarshipApplications.length})
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-ivory-soft border-b border-navy/15 text-[11px] font-bold uppercase tracking-wider text-navy/75">
                            <th className="py-2.5 px-3">Applicant &amp; Receipt</th>
                            <th className="py-2.5 px-3">Scholarship</th>
                            <th className="py-2.5 px-3">Academics &amp; Income</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3 text-right">Workflow Decision</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-navy/10 text-xs">
                          {db.scholarshipApplications.map((app) => (
                            <tr key={app.id} className="hover:bg-ivory-soft/60">
                              <td className="py-2.5 px-3 align-top">
                                <div className="font-bold text-navy">{app.studentName}</div>
                                <div className="text-[11px] text-navy/65">
                                  {app.memberId} · {app.batchOrYear}
                                </div>
                                <div className="text-[10px] text-navy/60">Receipt: {app.receiptCode}</div>
                              </td>
                              <td className="py-2.5 px-3 align-top">
                                <div className="font-semibold text-navy">{app.scholarshipTitle}</div>
                                <p className="text-[11px] text-navy/70 mt-0.5 max-w-xs">{app.statement}</p>
                              </td>
                              <td className="py-2.5 px-3 align-top">
                                <div className="font-semibold text-navy">{app.percentage}% Marks</div>
                                <div className="text-[11px] text-navy/65">
                                  Family Income: {formatInr(app.familyIncomeInr)}
                                </div>
                                <div className="text-[10px] text-navy/60">
                                  Docs: {app.documentsUploaded.join(", ")}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 align-top">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeClass(
                                    app.status
                                  )}`}
                                >
                                  {app.status}
                                </span>
                                {app.reviewedBy && (
                                  <div className="text-[10px] text-navy/60 mt-1">By: {app.reviewedBy}</div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 align-top text-right">
                                <div className="flex flex-wrap justify-end gap-1">
                                  {SCHOLARSHIP_STATUSES.map((st) => {
                                    const needsApprove = st === "Committee Verified" || st === "Approved" || st === "Disbursed";
                                    const needsReject = st === "Rejected";
                                    const needsEdit = st === "Under Review";
                                    const allowed =
                                      (needsApprove && rolePerms.canApprove) ||
                                      (needsReject && rolePerms.canReject) ||
                                      (needsEdit && rolePerms.canEdit);
                                    return (
                                      <button
                                        key={st}
                                        type="button"
                                        disabled={!allowed || app.status === st || busyKey === `scholarship_app-${app.id}`}
                                        onClick={() => handleAdminEntityUpdate("scholarship_app", app.id, st)}
                                        className={`px-2 py-1 rounded text-[10px] font-semibold border transition-colors ${
                                          app.status === st
                                            ? "bg-navy text-ivory border-navy"
                                            : "bg-ivory text-navy border-navy/20 hover:border-gold disabled:opacity-40"
                                        }`}
                                      >
                                        {st}
                                      </button>
                                    );
                                  })}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ==================== 4. WELFARE CASES TAB ==================== */}
        {activeTab === "welfare" && (
          <div className="space-y-4">
            {!rolePerms.modWelfare ? (
              <RbacLockNotice
                activeRole={activeRole}
                requiredPermission="manage_welfare"
                moduleTitle="Student Welfare Cases"
              />
            ) : db.welfareRequests.length === 0 ? (
              <EmptyState
                title="No welfare cases on record"
                description="Student emergency and welfare assistance requests will appear here for confidential verification."
              />
            ) : (
              <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-ivory-soft border-b border-navy/15 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-navy flex items-center gap-2">
                    <HeartHandshake className="w-4 h-4 text-gold-deep" />
                    Student Welfare &amp; Emergency Cases ({db.welfareRequests.length})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-ivory-soft border-b border-navy/15 text-[11px] font-bold uppercase tracking-wider text-navy/75">
                        <th className="py-2.5 px-3">Student &amp; Case ID</th>
                        <th className="py-2.5 px-3">Category &amp; Summary</th>
                        <th className="py-2.5 px-3">Amount &amp; Urgency</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Case Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy/10 text-xs">
                      {db.welfareRequests.map((req) => (
                        <tr key={req.id} className="hover:bg-ivory-soft/60">
                          <td className="py-2.5 px-3 align-top">
                            <div className="font-bold text-navy">{req.studentName}</div>
                            <div className="text-[11px] text-navy/65">
                              {req.id} · {req.memberId}
                            </div>
                            <div className="text-[10px] text-navy/60">Submitted: {req.submittedAt}</div>
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <div className="font-semibold text-navy flex items-center gap-1.5">
                              <span>{req.category}</span>
                              {req.privateConfidential && (
                                <span className="px-1.5 py-0.5 rounded bg-navy/10 border border-navy/20 text-[10px]">
                                  Confidential
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-navy/70 mt-0.5 max-w-md">{req.summary}</p>
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <div className="font-bold text-navy">{formatInr(req.amountRequestedInr)}</div>
                            <span
                              className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeClass(
                                req.urgency
                              )}`}
                            >
                              {req.urgency}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeClass(
                                req.status
                              )}`}
                            >
                              {req.status}
                            </span>
                            <div className="text-[10px] text-navy/60 mt-1">Handler: {req.assignedMember}</div>
                          </td>
                          <td className="py-2.5 px-3 align-top text-right">
                            <div className="flex flex-wrap justify-end gap-1">
                              {WELFARE_STATUSES.map((st) => {
                                const allowed =
                                  st === "Approved" || st === "Resolved" ? rolePerms.canApprove : rolePerms.canEdit;
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    disabled={!allowed || req.status === st || busyKey === `welfare-${req.id}`}
                                    onClick={() => handleAdminEntityUpdate("welfare", req.id, st)}
                                    className={`px-2 py-1 rounded text-[10px] font-semibold border transition-colors ${
                                      req.status === st
                                        ? "bg-navy text-ivory border-navy"
                                        : "bg-ivory text-navy border-navy/20 hover:border-gold disabled:opacity-40"
                                    }`}
                                  >
                                    {st}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 5. MENTORSHIP OVERSIGHT TAB ==================== */}
        {activeTab === "mentorship" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-ivory-soft border-b border-navy/15">
                  <h2 className="text-sm font-bold text-navy">Registered Alumni Mentors ({db.mentors.length})</h2>
                </div>
                <div className="divide-y divide-navy/10">
                  {db.mentors.map((mentor) => (
                    <div key={mentor.id} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-navy">{mentor.name}</p>
                        <p className="text-navy/70">
                          {mentor.designation} · {mentor.organization}
                        </p>
                        <p className="text-[11px] text-gold-deep font-semibold mt-0.5">
                          {mentor.specialization} · {mentor.experienceYears} yrs exp
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="px-2 py-0.5 rounded bg-gold/20 border border-gold/50 text-[10px] font-bold text-navy">
                          ★ {mentor.rating.toFixed(1)}
                        </span>
                        <p className="text-[11px] text-navy/65 mt-1">{mentor.sessionsCompleted} sessions</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-ivory-soft border-b border-navy/15">
                  <h2 className="text-sm font-bold text-navy">
                    Mentorship Session Bookings ({db.mentorshipBookings.length})
                  </h2>
                </div>
                {db.mentorshipBookings.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title="No mentorship bookings yet"
                      description="Student mentorship requests will display here."
                    />
                  </div>
                ) : (
                  <div className="divide-y divide-navy/10">
                    {db.mentorshipBookings.map((b) => (
                      <div key={b.id} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                        <div>
                          <p className="font-bold text-navy">
                            {b.studentName} → {b.mentorName}
                          </p>
                          <p className="text-navy/75 mt-0.5">{b.topic}</p>
                          <p className="text-[11px] text-navy/60 mt-0.5">
                            Slot: {b.preferredSlot} · {b.createdAt}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${getStatusBadgeClass(
                            b.status
                          )}`}
                        >
                          {b.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== 6. FINANCE & TREASURER TAB ==================== */}
        {activeTab === "finance" && (
          <div className="space-y-4">
            {!(rolePerms.modFinanceWrite || rolePerms.modFinanceRead) ? (
              <RbacLockNotice
                activeRole={activeRole}
                requiredPermission="view_finance_readonly"
                moduleTitle="Finance & Treasury"
              />
            ) : (
              <>
                {/* Auditor / Read-Only Enforcement Banner */}
                {!rolePerms.modFinanceWrite && (
                  <div className="bg-navy text-ivory rounded-xl p-4 border border-gold/50 flex items-center gap-3">
                    <Eye className="w-5 h-5 text-gold shrink-0" />
                    <div className="text-xs">
                      <p className="font-bold text-gold uppercase tracking-wider">
                        Auditor Read-Only Mode Active ({activeRole})
                      </p>
                      <p className="text-ivory/80 mt-0.5">
                        You have full read-only audit visibility across Donations, Fund Summaries, and Expense Vouchers.
                        Recording new expense vouchers requires Treasurer or Super Admin privileges.
                      </p>
                    </div>
                  </div>
                )}

                {/* Top Summary KPIs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-ivory border border-navy/15 rounded-xl p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-navy/60">Total Funds Collected</p>
                    <p className="text-2xl font-bold text-navy mt-1">{formatInr(totalCollected)}</p>
                  </div>
                  <div className="bg-ivory border border-navy/15 rounded-xl p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-navy/60">Total Utilized</p>
                    <p className="text-2xl font-bold text-navy mt-1">{formatInr(totalUtilized)}</p>
                  </div>
                  <div className="bg-ivory border border-gold/50 rounded-xl p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gold-deep">
                      Available Corpus Balance
                    </p>
                    <p className="text-2xl font-bold text-navy mt-1">{formatInr(totalCollected - totalUtilized)}</p>
                  </div>
                </div>

                {/* Fund Allocations & Utilization Breakdown */}
                <div className="bg-ivory border border-navy/15 rounded-xl p-4 space-y-3">
                  <h2 className="text-sm font-bold text-navy flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-gold-deep" />
                    Fund Allocations &amp; Utilization Breakdown
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {db.fundSummaries.map((fs) => {
                      const pct =
                        fs.collectedInr > 0 ? Math.min(100, Math.round((fs.utilizedInr / fs.collectedInr) * 100)) : 0;
                      return (
                        <div key={fs.fund} className="bg-ivory-soft border border-navy/15 rounded-lg p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-xs font-bold text-navy">{fs.fund}</h3>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gold/20 text-navy">
                              {pct}% used
                            </span>
                          </div>
                          <p className="text-[11px] text-navy/70">{fs.description}</p>
                          <div className="w-full h-2 rounded-full bg-navy/10 overflow-hidden">
                            <div className="h-full bg-gold" style={{ width: `${pct}%` }} />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-navy">
                            <span>Collected: {formatInr(fs.collectedInr)}</span>
                            <span>Utilized: {formatInr(fs.utilizedInr)}</span>
                          </div>
                          <div className="text-[10px] text-navy/65">
                            Balance: <strong>{formatInr(fs.collectedInr - fs.utilizedInr)}</strong> · Beneficiaries:{" "}
                            {fs.beneficiariesCount}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Record Expense Voucher Form (Only active for manage_finance) */}
                {rolePerms.modFinanceWrite && (
                  <form
                    onSubmit={handleAddExpense}
                    className="bg-ivory border border-gold/50 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-navy flex items-center gap-2">
                        <FileText className="w-4 h-4 text-gold-deep" />
                        Record Expense Voucher
                      </h2>
                      <span className="text-[11px] text-navy/65">Updates fund utilization &amp; audit trail</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">
                          Expense Title *
                        </label>
                        <input
                          type="text"
                          value={expenseTitle}
                          onChange={(e) => setExpenseTitle(e.target.value)}
                          placeholder="e.g. Semester Hostel Grant"
                          className="w-full px-3 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Fund Head *</label>
                        <select
                          value={expenseFund}
                          onChange={(e) => setExpenseFund(e.target.value as DonationRecord["fund"])}
                          className="w-full px-3 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                        >
                          {FUND_OPTIONS.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">
                          Amount (INR) *
                        </label>
                        <input
                          type="number"
                          min={100}
                          value={expenseAmount}
                          onChange={(e) => setExpenseAmount(e.target.value)}
                          placeholder="15000"
                          className="w-full px-3 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">
                          Beneficiary / Vendor *
                        </label>
                        <input
                          type="text"
                          value={expenseVendor}
                          onChange={(e) => setExpenseVendor(e.target.value)}
                          placeholder="e.g. ECA Student Welfare Trust"
                          className="w-full px-3 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                          required
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={busyKey === "add-expense" || !rolePerms.canAdd}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy text-ivory text-xs font-semibold hover:bg-navy-deep disabled:opacity-45 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5 text-gold" />
                        Record Expense Voucher
                      </button>
                    </div>
                  </form>
                )}

                {/* Donations & Expenses Tables */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
                    <div className="px-4 py-3 bg-ivory-soft border-b border-navy/15">
                      <h3 className="text-sm font-bold text-navy">Donations Ledger ({db.donations.length})</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-ivory-soft border-b border-navy/15 text-[10px] font-bold uppercase text-navy/70">
                            <th className="py-2 px-3">Receipt &amp; Date</th>
                            <th className="py-2 px-3">Donor &amp; Fund</th>
                            <th className="py-2 px-3 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-navy/10 text-xs">
                          {db.donations.map((d) => (
                            <tr key={d.id}>
                              <td className="py-2 px-3">
                                <div className="font-semibold text-navy">{d.receiptNo}</div>
                                <div className="text-[10px] text-navy/60">{d.date}</div>
                              </td>
                              <td className="py-2 px-3">
                                <div className="font-semibold text-navy">
                                  {d.isAnonymous ? "Anonymous Well-Wisher" : d.donorName}
                                </div>
                                <div className="text-[10px] text-navy/65">
                                  {d.fund} · {d.paymentMode}
                                </div>
                              </td>
                              <td className="py-2 px-3 text-right font-bold text-navy">
                                {formatInr(d.amountInr)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
                    <div className="px-4 py-3 bg-ivory-soft border-b border-navy/15">
                      <h3 className="text-sm font-bold text-navy">Expense Vouchers ({db.expenses.length})</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-ivory-soft border-b border-navy/15 text-[10px] font-bold uppercase text-navy/70">
                            <th className="py-2 px-3">Voucher &amp; Date</th>
                            <th className="py-2 px-3">Title &amp; Beneficiary</th>
                            <th className="py-2 px-3 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-navy/10 text-xs">
                          {db.expenses.map((ex) => (
                            <tr key={ex.id}>
                              <td className="py-2 px-3">
                                <div className="font-semibold text-navy">{ex.voucherNo}</div>
                                <div className="text-[10px] text-navy/60">{ex.date}</div>
                              </td>
                              <td className="py-2 px-3">
                                <div className="font-semibold text-navy">{ex.title}</div>
                                <div className="text-[10px] text-navy/65">
                                  {ex.fund} · {ex.beneficiaryOrVendor}
                                </div>
                              </td>
                              <td className="py-2 px-3 text-right font-bold text-navy">
                                {formatInr(ex.amountInr)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ==================== 7. CONTENT & NEWS TAB ==================== */}
        {activeTab === "content" && (
          <div className="space-y-4">
            {!rolePerms.modContent ? (
              <RbacLockNotice
                activeRole={activeRole}
                requiredPermission="manage_content"
                moduleTitle="News & Achievements Publishing"
              />
            ) : (
              <>
                <form onSubmit={handlePublishNews} className="bg-ivory border border-navy/15 rounded-xl p-4 space-y-3">
                  <h2 className="text-sm font-bold text-navy flex items-center gap-2">
                    <Newspaper className="w-4 h-4 text-gold-deep" />
                    Publish News, Announcement or Achievement
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Headline *</label>
                      <input
                        type="text"
                        value={newsTitle}
                        onChange={(e) => setNewsTitle(e.target.value)}
                        placeholder="e.g. ECA Meena Annual Scholarship Disbursement Schedule 2026"
                        className="w-full px-3 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Category *</label>
                      <select
                        value={newsCategory}
                        onChange={(e) => setNewsCategory(e.target.value as NewsAchievement["category"])}
                        className="w-full px-3 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                      >
                        {NEWS_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Summary *</label>
                    <textarea
                      rows={2}
                      value={newsSummary}
                      onChange={(e) => setNewsSummary(e.target.value)}
                      placeholder="Write concise announcement or achievement details..."
                      className="w-full px-3 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                      required
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busyKey === "publish-news" || !rolePerms.canAdd}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy text-ivory text-xs font-semibold hover:bg-navy-deep disabled:opacity-45 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 text-gold" />
                      Publish Update
                    </button>
                  </div>
                </form>

                <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 bg-ivory-soft border-b border-navy/15">
                    <h3 className="text-sm font-bold text-navy">Published Bulletins ({db.news.length})</h3>
                  </div>
                  <div className="divide-y divide-navy/10">
                    {db.news.map((item) => (
                      <div key={item.id} className="p-3.5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-gold/20 border border-gold/50 text-[10px] font-bold text-navy">
                              {item.category}
                            </span>
                            <span className="text-[11px] text-navy/60">
                              {item.date} · By {item.author}
                            </span>
                          </div>
                          <p className="font-bold text-navy">{item.title}</p>
                          <p className="text-navy/75">{item.summary}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ==================== 8. EVENTS TAB ==================== */}
        {activeTab === "events" && (
          <div className="space-y-4">
            {!rolePerms.modEvents ? (
              <RbacLockNotice
                activeRole={activeRole}
                requiredPermission="manage_events"
                moduleTitle="Events Publishing"
              />
            ) : (
              <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-ivory-soft border-b border-navy/15">
                  <h2 className="text-sm font-bold text-navy flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gold-deep" />
                    Association Events &amp; Seminars ({db.events.length})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-ivory-soft border-b border-navy/15 text-[11px] font-bold uppercase tracking-wider text-navy/75">
                        <th className="py-2.5 px-3">Event &amp; Category</th>
                        <th className="py-2.5 px-3">Schedule &amp; Venue</th>
                        <th className="py-2.5 px-3">Registrations</th>
                        <th className="py-2.5 px-3">Visibility</th>
                        <th className="py-2.5 px-3 text-right">Publish Toggle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy/10 text-xs">
                      {db.events.map((ev) => (
                        <tr key={ev.id} className="hover:bg-ivory-soft/60">
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-navy">{ev.title}</div>
                            <div className="text-[11px] text-navy/65">
                              {ev.category} · {ev.mode}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-navy">
                              {ev.date} · {ev.time}
                            </div>
                            <div className="text-[11px] text-navy/65">{ev.venue}</div>
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-navy">
                            {ev.registrationsCount} / {ev.capacity}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeClass(
                                ev.isPublished ? "Published" : "Draft"
                              )}`}
                            >
                              {ev.isPublished ? "Published" : "Unpublished"}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              disabled={!rolePerms.canEdit || busyKey === `event-${ev.id}`}
                              onClick={() =>
                                handleAdminEntityUpdate("event", ev.id, ev.isPublished ? "Draft" : "Published")
                              }
                              className="px-2.5 py-1 rounded border border-navy/25 bg-ivory text-[11px] font-semibold text-navy hover:bg-navy hover:text-ivory disabled:opacity-40 transition-colors"
                            >
                              {ev.isPublished ? "Unpublish" : "Publish"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 9. JOBS & OPPORTUNITIES TAB ==================== */}
        {activeTab === "opportunities" && (
          <div className="space-y-4">
            {!rolePerms.modOpportunities ? (
              <RbacLockNotice
                activeRole={activeRole}
                requiredPermission="manage_opportunities"
                moduleTitle="Jobs & Referral Board"
              />
            ) : (
              <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-ivory-soft border-b border-navy/15">
                  <h2 className="text-sm font-bold text-navy flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-gold-deep" />
                    Jobs, Internships &amp; Alumni Referrals ({db.opportunities.length})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-ivory-soft border-b border-navy/15 text-[11px] font-bold uppercase tracking-wider text-navy/75">
                        <th className="py-2.5 px-3">Role &amp; Organization</th>
                        <th className="py-2.5 px-3">Type &amp; Location</th>
                        <th className="py-2.5 px-3">Posted By &amp; Deadline</th>
                        <th className="py-2.5 px-3">Board Status</th>
                        <th className="py-2.5 px-3 text-right">Moderation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy/10 text-xs">
                      {db.opportunities.map((job) => (
                        <tr key={job.id} className="hover:bg-ivory-soft/60">
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-navy">{job.title}</div>
                            <div className="text-[11px] text-navy/65">{job.organization}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-navy">
                              {job.type} · {job.experience}
                            </div>
                            <div className="text-[11px] text-navy/65">{job.location}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="text-navy">{job.postedBy}</div>
                            <div className="text-[11px] text-navy/65">Deadline: {job.deadline}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadgeClass(
                                job.isApproved ? "Approved" : "Hidden"
                              )}`}
                            >
                              {job.isApproved ? "Approved" : "Hidden"}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              disabled={!rolePerms.canEdit || busyKey === `opportunity-${job.id}`}
                              onClick={() =>
                                handleAdminEntityUpdate(
                                  "opportunity",
                                  job.id,
                                  job.isApproved ? "Hidden" : "Approved"
                                )
                              }
                              className="px-2.5 py-1 rounded border border-navy/25 bg-ivory text-[11px] font-semibold text-navy hover:bg-navy hover:text-ivory disabled:opacity-40 transition-colors"
                            >
                              {job.isApproved ? "Hide Listing" : "Approve Listing"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 10. NOTIFICATIONS & COMPLAINTS TAB ==================== */}
        {activeTab === "notifications" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Admin Notifications */}
            <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-ivory-soft border-b border-navy/15 flex items-center justify-between">
                <h2 className="text-sm font-bold text-navy flex items-center gap-2">
                  <Bell className="w-4 h-4 text-gold-deep" />
                  Admin System Notifications ({adminNotifications.length})
                </h2>
                <span className="text-[11px] font-semibold text-gold-deep">
                  {unreadAdminNotifications} unread
                </span>
              </div>
              {adminNotifications.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="No admin notifications"
                    description="New registration alerts and complaint tickets will appear here."
                  />
                </div>
              ) : (
                <div className="divide-y divide-navy/10">
                  {adminNotifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3.5 flex items-start justify-between gap-3 text-xs ${
                        !n.read ? "bg-gold/10" : ""
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-navy">{n.title}</span>
                          <span className="px-1.5 py-0.5 rounded bg-ivory-soft border border-navy/15 text-[10px] text-navy/70">
                            {n.channel}
                          </span>
                        </div>
                        <p className="text-navy/75">{n.message}</p>
                        <p className="text-[10px] text-navy/55">{n.createdAt}</p>
                      </div>
                      {!n.read ? (
                        <button
                          type="button"
                          disabled={busyKey === `notif-${n.id}`}
                          onClick={() => handleMarkNotificationRead(n.id)}
                          className="shrink-0 px-2 py-1 rounded border border-navy/25 bg-ivory text-[10px] font-semibold text-navy hover:bg-navy hover:text-ivory transition-colors"
                        >
                          Mark Read
                        </button>
                      ) : (
                        <span className="text-[10px] font-semibold text-navy/50 shrink-0">Read</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Complaints & Support Tickets */}
            <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-ivory-soft border-b border-navy/15 flex items-center justify-between">
                <h2 className="text-sm font-bold text-navy flex items-center gap-2">
                  <MessageSquareWarning className="w-4 h-4 text-gold-deep" />
                  Complaints &amp; Governance Tickets ({db.complaints.length})
                </h2>
                <span className="text-[11px] font-semibold text-gold-deep">{openComplaintsCount} open</span>
              </div>
              {db.complaints.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="No active complaints"
                    description="All member support tickets and governance complaints have been cleared."
                  />
                </div>
              ) : (
                <div className="divide-y divide-navy/10">
                  {db.complaints.map((c) => (
                    <div key={c.id} className="p-3.5 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-bold text-navy">{c.subject}</span>
                          <p className="text-[11px] text-navy/65">
                            {c.id} · {c.memberName} ({c.memberId}) · {c.category} · {c.createdAt}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${getStatusBadgeClass(
                            c.status
                          )}`}
                        >
                          {c.status}
                        </span>
                      </div>
                      <p className="text-navy/80">{c.description}</p>
                      {c.resolutionNote && (
                        <div className="bg-ivory-soft border border-navy/15 rounded p-2 text-[11px] text-navy">
                          <strong>Resolution Note:</strong> {c.resolutionNote}
                        </div>
                      )}
                      {c.status !== "Resolved" && rolePerms.canEdit && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            value={complaintNotes[c.id] || ""}
                            onChange={(e) => setComplaintNotes((prev) => ({ ...prev, [c.id]: e.target.value }))}
                            placeholder="Add resolution note..."
                            className="flex-1 px-2.5 py-1 text-xs bg-ivory-soft border border-navy/20 rounded text-navy"
                          />
                          <div className="flex gap-1.5">
                            {c.status === "Open" && (
                              <button
                                type="button"
                                disabled={busyKey === `complaint-${c.id}`}
                                onClick={() => handleResolveComplaint(c.id, "In Review")}
                                className="px-2.5 py-1 rounded border border-navy/25 bg-ivory text-[11px] font-semibold text-navy hover:bg-ivory-soft"
                              >
                                In Review
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyKey === `complaint-${c.id}`}
                              onClick={() => handleResolveComplaint(c.id, "Resolved")}
                              className="px-2.5 py-1 rounded bg-navy text-ivory text-[11px] font-semibold hover:bg-navy-deep"
                            >
                              Resolve
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== 11. AUDIT LOGS TAB ==================== */}
        {activeTab === "audit" && (
          <div className="space-y-4">
            {!rolePerms.modAudit ? (
              <RbacLockNotice
                activeRole={activeRole}
                requiredPermission="view_audit_logs"
                moduleTitle="Immutable Audit Logs"
              />
            ) : (
              <>
                <div className="bg-ivory border border-navy/15 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-gold-deep" />
                    <h2 className="text-sm font-bold text-navy">
                      Immutable Governance Audit Trail ({filteredAuditLogs.length})
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-navy/50 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={auditSearch}
                        onChange={(e) => setAuditSearch(e.target.value)}
                        placeholder="Search actor, action, target..."
                        className="pl-8 pr-3 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy w-56"
                      />
                    </div>
                    <select
                      value={auditRoleFilter}
                      onChange={(e) => setAuditRoleFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                    >
                      <option value="All">All Officer Roles</option>
                      {allRoles.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {filteredAuditLogs.length === 0 ? (
                  <EmptyState
                    title="No matching audit log entries"
                    description="Clear the search filter to inspect the complete governance log."
                    actionLabel="Clear Search"
                    onAction={() => {
                      setAuditSearch("");
                      setAuditRoleFilter("All");
                    }}
                  />
                ) : (
                  <div className="bg-ivory border border-navy/15 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-ivory-soft border-b border-navy/15 text-[11px] font-bold uppercase tracking-wider text-navy/75">
                            <th className="py-2.5 px-3">Log ID &amp; Timestamp</th>
                            <th className="py-2.5 px-3">Officer &amp; Role</th>
                            <th className="py-2.5 px-3">Action Executed</th>
                            <th className="py-2.5 px-3">Target</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-navy/10 text-xs">
                          {filteredAuditLogs.map((log) => (
                            <tr key={log.id} className="hover:bg-ivory-soft/60">
                              <td className="py-2 px-3">
                                <div className="font-semibold text-navy">{log.id}</div>
                                <div className="text-[10px] text-navy/60">{log.timestamp}</div>
                              </td>
                              <td className="py-2 px-3">
                                <div className="font-semibold text-navy">{log.actorName}</div>
                                <span className="inline-block px-1.5 py-0.5 rounded bg-ivory-soft border border-navy/15 text-[10px] font-semibold text-navy">
                                  {log.actorRole}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-navy">{log.action}</td>
                              <td className="py-2 px-3 font-semibold text-navy">{log.target}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>

      {/* ==================== MODAL: VIEW COMPLETE MEMBER DOSSIER & HISTORY ==================== */}
      {viewedMember && (
        <div className="fixed inset-0 z-50 bg-navy-deep/75 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-ivory border border-gold/60 rounded-2xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto shadow-xl">
            <div className="bg-navy text-ivory px-5 py-4 flex items-start justify-between gap-4 border-b border-gold/40">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-gold">
                  Member Dossier · {viewedMember.id}
                </p>
                <h2 className="font-editorial text-lg font-bold text-ivory">{viewedMember.fullName}</h2>
                <p className="text-xs text-ivory/75">
                  {viewedMember.designation} at {viewedMember.organization}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewMemberId(null)}
                className="p-1.5 rounded-lg border border-ivory/25 text-ivory hover:border-gold hover:text-gold"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded font-bold ${getStatusBadgeClass(viewedMember.status)}`}>
                  {viewedMember.status}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-gold/20 border border-gold/50 font-semibold text-navy">
                  {viewedMember.category}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-ivory-soft border border-navy/20 font-semibold text-navy">
                  Profile: {viewedMember.profileCompletion}%
                </span>
                {viewedMember.assignedAdminRole && (
                  <span className="px-2.5 py-0.5 rounded bg-navy text-gold border border-gold font-bold">
                    Admin Role: {viewedMember.assignedAdminRole}
                  </span>
                )}
                {viewedMember.isMentor && (
                  <span className="px-2.5 py-0.5 rounded bg-ivory-soft border border-navy/20 font-semibold text-navy">
                    Active Mentor
                  </span>
                )}
                {viewedMember.isBloodDonor && (
                  <span className="px-2.5 py-0.5 rounded bg-ivory-soft border border-navy/20 font-semibold text-navy">
                    Blood Donor {viewedMember.bloodGroup ? `(${viewedMember.bloodGroup})` : ""}
                  </span>
                )}
              </div>

              {viewedMember.rejectionReason && (
                <div className="bg-ivory-soft border border-navy/25 rounded-lg p-3 text-navy">
                  <strong>Rejection Reason:</strong> {viewedMember.rejectionReason}
                </div>
              )}

              {activeRole === "Super Admin" && (
                <div className="bg-gold/10 border border-gold/60 rounded-xl p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-navy flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-gold-deep" />
                      Committee / Admin Role Assignment (Google OAuth)
                    </span>
                    {viewedMember.assignedAdminRole && (
                      <span className="text-[10px] font-bold text-gold-deep">
                        Currently: {viewedMember.assignedAdminRole}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      aria-label="Assign Admin Role"
                      value={viewRoleDraft}
                      onChange={(e) => setViewRoleDraft(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-navy/25 bg-ivory text-xs font-semibold text-navy focus:outline-none focus:border-gold"
                    >
                      <option value="">None (Regular Member)</option>
                      {allRoles.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={
                        busyKey === `view-role-${viewedMember.id}` ||
                        viewRoleDraft === (viewedMember.assignedAdminRole || "")
                      }
                      onClick={() => void handleSaveViewModalRole()}
                      className="px-3.5 py-1.5 rounded-lg bg-navy text-ivory text-xs font-semibold hover:bg-navy-deep disabled:opacity-45 transition-colors cursor-pointer"
                    >
                      {busyKey === `view-role-${viewedMember.id}` ? "Saving..." : "Save Role"}
                    </button>
                  </div>
                  <p className="text-[11px] text-navy/75">
                    Authorizes this member&apos;s Google Gmail ({viewedMember.email || "no email set"}) to sign in to
                    the Admin ERP when status is Approved.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-ivory-soft border border-navy/15 rounded-xl p-3.5">
                <div>
                  <span className="text-[10px] font-bold uppercase text-navy/60">Academic Lineage</span>
                  <p className="font-semibold text-navy mt-0.5">
                    {viewedMember.department} · {viewedMember.degree} ({viewedMember.qualification})
                  </p>
                  <p className="text-navy/70">
                    Admission: {viewedMember.admissionYear} · Passing: {viewedMember.passingYear || viewedMember.batchYear}
                  </p>
                  <p className="text-navy/70">{viewedMember.college}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-navy/60">Contact &amp; Location</span>
                  <p className="font-semibold text-navy mt-0.5">{viewedMember.email}</p>
                  <p className="text-navy/70">{viewedMember.phone}</p>
                  <p className="text-navy/70">
                    {viewedMember.city}, {viewedMember.state}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-navy/60">Career &amp; Group</span>
                  <p className="font-semibold text-navy mt-0.5">
                    {viewedMember.occupation} ({viewedMember.professionGroup})
                  </p>
                  <p className="text-navy/70">
                    {viewedMember.designation} · {viewedMember.organization}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-navy/60">Verification &amp; Joined</span>
                  <p className="text-navy mt-0.5">
                    Mobile: {viewedMember.mobileVerified ? "Verified" : "Unverified"} · Email:{" "}
                    {viewedMember.emailVerified ? "Verified" : "Unverified"}
                  </p>
                  <p className="text-navy/70">Joined: {viewedMember.joinedDate}</p>
                </div>
              </div>

              {viewedMember.bio && (
                <div>
                  <p className="text-[10px] font-bold uppercase text-navy/60 mb-1">Biography</p>
                  <p className="text-navy/80 leading-relaxed">{viewedMember.bio}</p>
                </div>
              )}

              {viewedMember.skills.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase text-navy/60 mb-1">Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {viewedMember.skills.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded bg-ivory-soft border border-navy/15 text-[11px] text-navy"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Member History Log */}
              <div className="border-t border-navy/15 pt-3 space-y-2">
                <h3 className="text-xs font-bold text-navy flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-gold-deep" />
                  Member Lifecycle History ({viewedMember.history.length})
                </h3>
                {viewedMember.history.length === 0 ? (
                  <p className="text-navy/60">No history entries recorded.</p>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {viewedMember.history.map((h, idx) => (
                      <div key={idx} className="bg-ivory-soft border border-navy/15 rounded-lg px-3 py-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-navy">{h.action}</span>
                          <span className="text-navy/60">{h.timestamp}</span>
                        </div>
                        <p className="text-[11px] text-navy/70">Actor: {h.actor}</p>
                        {h.note && <p className="text-[11px] text-gold-deep mt-0.5">Note: {h.note}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: ADD / EDIT MEMBER ==================== */}
      {(addMemberOpen || editMemberId) && (
        <div className="fixed inset-0 z-50 bg-navy-deep/75 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveMemberForm}
            className="bg-ivory border border-gold/60 rounded-2xl max-w-3xl w-full max-h-[90dvh] overflow-y-auto shadow-xl"
          >
            <div className="bg-navy text-ivory px-5 py-4 flex items-center justify-between border-b border-gold/40">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-gold">
                  {editMemberId ? `Edit Member · ${editMemberId}` : "Manual CRM Enrollment"}
                </p>
                <h2 className="font-editorial text-lg font-bold text-ivory">
                  {editMemberId ? "Update Member Profile" : "Add New Member to Association CRM"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddMemberOpen(false);
                  setEditMemberId(null);
                }}
                className="p-1.5 rounded-lg border border-ivory/25 text-ivory hover:border-gold hover:text-gold"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={memberForm.fullName}
                  onChange={(e) => setMemberForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={memberForm.email}
                  onChange={(e) => setMemberForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Phone *</label>
                <input
                  type="text"
                  required
                  value={memberForm.phone}
                  onChange={(e) => setMemberForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Department *</label>
                <select
                  value={memberForm.department}
                  onChange={(e) => setMemberForm((f) => ({ ...f, department: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Admission Year *</label>
                <input
                  type="text"
                  required
                  value={memberForm.admissionYear}
                  onChange={(e) => setMemberForm((f) => ({ ...f, admissionYear: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Passing Year *</label>
                <input
                  type="text"
                  required
                  value={memberForm.passingYear}
                  onChange={(e) => setMemberForm((f) => ({ ...f, passingYear: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Degree</label>
                <input
                  type="text"
                  value={memberForm.degree}
                  onChange={(e) => setMemberForm((f) => ({ ...f, degree: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Qualification *</label>
                <input
                  type="text"
                  required
                  value={memberForm.qualification}
                  onChange={(e) => setMemberForm((f) => ({ ...f, qualification: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Membership Category</label>
                <select
                  value={memberForm.category}
                  onChange={(e) => setMemberForm((f) => ({ ...f, category: e.target.value as MembershipCategory }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                >
                  {MEMBERSHIP_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Profession Group</label>
                <select
                  value={memberForm.professionGroup}
                  onChange={(e) =>
                    setMemberForm((f) => ({ ...f, professionGroup: e.target.value as MemberProfessionGroup }))
                  }
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                >
                  {PROFESSION_GROUPS.map((pg) => (
                    <option key={pg} value={pg}>
                      {pg}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Occupation *</label>
                <input
                  type="text"
                  required
                  value={memberForm.occupation}
                  onChange={(e) => setMemberForm((f) => ({ ...f, occupation: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Organization *</label>
                <input
                  type="text"
                  required
                  value={memberForm.organization}
                  onChange={(e) => setMemberForm((f) => ({ ...f, organization: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Designation *</label>
                <input
                  type="text"
                  required
                  value={memberForm.designation}
                  onChange={(e) => setMemberForm((f) => ({ ...f, designation: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Full Address</label>
                <input
                  type="text"
                  value={memberForm.address}
                  onChange={(e) => setMemberForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="Village / Post / Tehsil / District"
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={memberForm.city}
                  onChange={(e) => setMemberForm((f) => ({ ...f, city: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">State *</label>
                <input
                  type="text"
                  required
                  value={memberForm.state}
                  onChange={(e) => setMemberForm((f) => ({ ...f, state: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>

              {!editMemberId && (
                <div>
                  <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Initial Status</label>
                  <select
                    value={memberForm.status}
                    onChange={(e) => setMemberForm((f) => ({ ...f, status: e.target.value as "Pending" | "Approved" }))}
                    className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                  >
                    <option value="Approved">Approved</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              )}

              {editMemberId && activeRole === "Super Admin" && (
                <div className="sm:col-span-2 lg:col-span-3 bg-gold/10 border border-gold/60 rounded-xl p-3">
                  <label className="block text-[10px] font-bold uppercase text-navy mb-1">
                    Committee / Admin Role Assignment (Google OAuth Access)
                  </label>
                  <select
                    value={memberForm.assignedAdminRole}
                    onChange={(e) => setMemberForm((f) => ({ ...f, assignedAdminRole: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-ivory border border-navy/25 rounded-lg text-navy font-semibold"
                  >
                    <option value="">None (Regular Member)</option>
                    {allRoles.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-navy/75 mt-1">
                    Assigning a role authorizes this Approved member&apos;s Gmail to sign in to the Admin ERP via Google
                    OAuth.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">LinkedIn URL</label>
                <input
                  type="text"
                  value={memberForm.linkedinUrl}
                  onChange={(e) => setMemberForm((f) => ({ ...f, linkedinUrl: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Blood Group</label>
                <input
                  type="text"
                  value={memberForm.bloodGroup}
                  onChange={(e) => setMemberForm((f) => ({ ...f, bloodGroup: e.target.value }))}
                  placeholder="e.g. O+"
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={memberForm.skillsText}
                  onChange={(e) => setMemberForm((f) => ({ ...f, skillsText: e.target.value }))}
                  placeholder="Cloud Architecture, GATE Mentoring, Structural Design"
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-[10px] font-bold uppercase text-navy/65 mb-1">Bio</label>
                <textarea
                  rows={2}
                  value={memberForm.bio}
                  onChange={(e) => setMemberForm((f) => ({ ...f, bio: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-1.5 font-semibold text-navy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={memberForm.mobileVerified}
                    onChange={(e) => setMemberForm((f) => ({ ...f, mobileVerified: e.target.checked }))}
                    className="h-4 w-4 accent-navy"
                  />
                  Mobile Verified
                </label>
                <label className="inline-flex items-center gap-1.5 font-semibold text-navy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={memberForm.emailVerified}
                    onChange={(e) => setMemberForm((f) => ({ ...f, emailVerified: e.target.checked }))}
                    className="h-4 w-4 accent-navy"
                  />
                  Email Verified
                </label>
                <label className="inline-flex items-center gap-1.5 font-semibold text-navy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={memberForm.isMentor}
                    onChange={(e) => setMemberForm((f) => ({ ...f, isMentor: e.target.checked }))}
                    className="h-4 w-4 accent-navy"
                  />
                  Alumni Mentor
                </label>
                <label className="inline-flex items-center gap-1.5 font-semibold text-navy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={memberForm.isBloodDonor}
                    onChange={(e) => setMemberForm((f) => ({ ...f, isBloodDonor: e.target.checked }))}
                    className="h-4 w-4 accent-navy"
                  />
                  Blood Donor
                </label>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-ivory-soft border-t border-navy/15 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setAddMemberOpen(false);
                  setEditMemberId(null);
                }}
                className="px-3.5 py-1.5 rounded-lg border border-navy/25 bg-ivory text-xs font-semibold text-navy"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyKey === "member-form"}
                className="px-4 py-1.5 rounded-lg bg-navy text-ivory text-xs font-semibold hover:bg-navy-deep"
              >
                {editMemberId ? "Save Changes" : "Create Member"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: REJECT MEMBER WITH REASON ==================== */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-navy-deep/75 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-ivory border border-gold/60 rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto shadow-xl">
            <div className="bg-navy text-ivory px-5 py-3.5 flex items-center justify-between border-b border-gold/40">
              <h2 className="text-sm font-bold text-ivory">Reject Membership · {rejectTarget.id}</h2>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="text-ivory/80 hover:text-gold"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <p className="text-navy">
                Provide a clear reason for rejecting <strong>{rejectTarget.fullName}</strong>. This note is stored in
                the member&apos;s history and emailed to the applicant.
              </p>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Admission year / ECA roll details could not be verified."
                className="w-full px-3 py-2 bg-ivory-soft border border-navy/20 rounded-lg text-navy"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-3 py-1.5 rounded-lg border border-navy/25 bg-ivory text-navy font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!rejectReason.trim() || busyKey === `lifecycle-${rejectTarget.id}-reject`}
                  onClick={async () => {
                    const target = rejectTarget;
                    const reason = rejectReason.trim();
                    setRejectTarget(null);
                    await handleLifecycleAction(target, "reject", reason);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-navy text-ivory font-semibold hover:bg-navy-deep disabled:opacity-45"
                >
                  Confirm Rejection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CONFIRM PERMANENT DELETE ==================== */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-navy-deep/75 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-ivory border border-gold rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto shadow-xl">
            <div className="bg-navy-deep text-ivory px-5 py-3.5 flex items-center justify-between border-b border-gold/50">
              <div className="flex items-center gap-2 text-gold">
                <AlertTriangle className="w-4 h-4" />
                <h2 className="text-sm font-bold">Permanent Member Removal</h2>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-ivory/80 hover:text-gold"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <p className="text-navy leading-relaxed">
                Are you sure you want to permanently delete <strong>{deleteTarget.fullName}</strong> (
                <code>{deleteTarget.id}</code>)? This action permanently removes the member record and cannot be undone.
              </p>
              <div className="bg-ivory-soft border border-navy/20 rounded-lg p-2.5 text-[11px] text-navy/80">
                Tip: If you only want to revoke access temporarily while keeping the record, use <strong>Suspend</strong>{" "}
                or <strong>Deactivate</strong> instead.
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-3 py-1.5 rounded-lg border border-navy/25 bg-ivory text-navy font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyKey === `lifecycle-${deleteTarget.id}-delete`}
                  onClick={async () => {
                    const target = deleteTarget;
                    setDeleteTarget(null);
                    await handleLifecycleAction(target, "delete");
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-navy-deep text-gold border border-gold/60 font-semibold hover:bg-navy"
                >
                  Permanently Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: BULK CSV / EXCEL IMPORT ==================== */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-deep/75 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-ivory border border-gold/60 rounded-2xl max-w-4xl w-full max-h-[90dvh] overflow-y-auto shadow-xl">
            <div className="bg-navy text-ivory px-5 py-4 flex items-center justify-between border-b border-gold/40">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-gold">Bulk CRM Importer</p>
                <h2 className="font-editorial text-lg font-bold text-ivory flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-gold" />
                  Import Alumni Batch via CSV / Excel Paste
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="p-1.5 rounded-lg border border-ivory/25 text-ivory hover:border-gold hover:text-gold"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-navy/75">
                  Format:{" "}
                  <code className="bg-ivory-soft px-1.5 py-0.5 rounded border border-navy/15">
                    fullName,email,phone,department,admissionYear,passingYear,city,state,occupation,organization,designation
                  </code>
                </p>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-navy/25 bg-ivory-soft text-navy font-semibold cursor-pointer hover:border-navy">
                    <Upload className="w-3.5 h-3.5" />
                    Upload .csv
                    <input type="file" accept=".csv,.txt" onChange={handleCsvFileUpload} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setCsvRawText(SAMPLE_CSV_BATCH);
                      setImportSummary(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-gold/20 border border-gold/60 text-navy font-semibold hover:bg-gold/30"
                  >
                    Load Sample Batch
                  </button>
                </div>
              </div>

              <textarea
                rows={5}
                value={csvRawText}
                onChange={(e) => {
                  setCsvRawText(e.target.value);
                  setImportSummary(null);
                }}
                placeholder="Paste CSV or Excel comma-separated rows here..."
                className="w-full p-3 bg-ivory-soft border border-navy/20 rounded-lg font-mono text-[11px] text-navy"
              />

              {importSummary && (
                <div className="bg-gold/15 border border-gold/60 rounded-lg p-3 text-navy font-semibold">
                  Import complete: {importSummary.importedCount} members added, {importSummary.skippedDuplicates}{" "}
                  duplicates skipped.
                </div>
              )}

              {/* Preview Table */}
              {parsedImportRows.length > 0 && (
                <div className="border border-navy/15 rounded-xl overflow-hidden">
                  <div className="px-3 py-2 bg-ivory-soft border-b border-navy/15 flex items-center justify-between">
                    <span className="font-bold text-navy">
                      Preview ({validImportRows.length} valid / {parsedImportRows.length} total rows)
                    </span>
                  </div>
                  <div className="overflow-x-auto max-h-52">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-ivory-soft border-b border-navy/15 text-navy/70 font-bold">
                          <th className="py-1.5 px-2.5">Valid</th>
                          <th className="py-1.5 px-2.5">Name</th>
                          <th className="py-1.5 px-2.5">Email</th>
                          <th className="py-1.5 px-2.5">Phone</th>
                          <th className="py-1.5 px-2.5">Dept / Batch</th>
                          <th className="py-1.5 px-2.5">City / Role</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-navy/10">
                        {parsedImportRows.map((row, idx) => (
                          <tr key={idx}>
                            <td className="py-1.5 px-2.5">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  row.valid
                                    ? "bg-navy text-ivory"
                                    : "bg-gold/20 text-gold-deep border border-gold/50"
                                }`}
                              >
                                {row.valid ? "OK" : "Invalid"}
                              </span>
                            </td>
                            <td className="py-1.5 px-2.5 font-semibold text-navy">{row.fullName}</td>
                            <td className="py-1.5 px-2.5 text-navy/80">{row.email}</td>
                            <td className="py-1.5 px-2.5 text-navy/80">{row.phone}</td>
                            <td className="py-1.5 px-2.5 text-navy/80">
                              {row.department} ({row.admissionYear}-{row.passingYear})
                            </td>
                            <td className="py-1.5 px-2.5 text-navy/80">
                              {row.city} · {row.designation}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-navy/25 bg-ivory font-semibold text-navy"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={validImportRows.length === 0 || busyKey === "bulk-import"}
                  onClick={handleBulkImportSubmit}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-navy text-ivory font-semibold hover:bg-navy-deep disabled:opacity-45"
                >
                  <Upload className="w-3.5 h-3.5 text-gold" />
                  Import {validImportRows.length} Valid Rows
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
