import { AdminRole, GranularPermission } from "./types";

export type AdminPermission =
  | "manage_members"
  | "manage_scholarships"
  | "manage_welfare"
  | "manage_finance"
  | "view_finance_readonly"
  | "manage_events"
  | "manage_opportunities"
  | "manage_content"
  | "manage_committee"
  | "view_audit_logs"
  | "manage_settings";

export const ALL_GRANULAR_PERMISSIONS: { key: GranularPermission; label: string }[] = [
  { key: "view", label: "View" },
  { key: "add", label: "Add" },
  { key: "edit", label: "Edit" },
  { key: "approve", label: "Approve" },
  { key: "reject", label: "Reject" },
  { key: "delete", label: "Delete" },
  { key: "export", label: "Export" },
  { key: "manage_settings", label: "Manage Settings" },
];

export const DEFAULT_GRANULAR_ROLE_PERMISSIONS: Record<string, GranularPermission[]> = {
  "Super Admin": ["view", "add", "edit", "approve", "reject", "delete", "export", "manage_settings"],
  President: ["view", "add", "edit", "approve", "reject", "export"],
  "Vice President": ["view", "add", "edit", "approve", "reject", "export"],
  "General Secretary": ["view", "add", "edit", "approve", "export", "manage_settings"],
  Treasurer: ["view", "add", "edit", "export"],
  "Education Committee": ["view", "add", "edit", "approve", "reject", "export"],
  "Welfare Committee": ["view", "add", "edit", "approve", "reject"],
  "Event Coordinator": ["view", "add", "edit", "export"],
  "Membership Coordinator": ["view", "add", "edit", "approve", "reject", "export"],
  "Content Manager": ["view", "add", "edit", "approve"],
  Auditor: ["view", "export"],
};

export const ROLE_PERMISSIONS: Record<string, AdminPermission[]> = {
  "Super Admin": [
    "manage_members",
    "manage_scholarships",
    "manage_welfare",
    "manage_finance",
    "view_finance_readonly",
    "manage_events",
    "manage_opportunities",
    "manage_content",
    "manage_committee",
    "view_audit_logs",
    "manage_settings",
  ],
  President: [
    "manage_members",
    "manage_scholarships",
    "manage_welfare",
    "view_finance_readonly",
    "manage_events",
    "manage_opportunities",
    "manage_content",
    "manage_committee",
    "view_audit_logs",
  ],
  "Vice President": [
    "manage_members",
    "manage_scholarships",
    "manage_welfare",
    "manage_events",
    "manage_opportunities",
    "view_audit_logs",
  ],
  "General Secretary": [
    "manage_members",
    "manage_events",
    "manage_opportunities",
    "manage_content",
    "manage_committee",
    "view_audit_logs",
    "manage_settings",
  ],
  Treasurer: ["manage_finance", "view_finance_readonly", "view_audit_logs"],
  "Education Committee": ["manage_scholarships", "manage_opportunities"],
  "Welfare Committee": ["manage_welfare"],
  "Event Coordinator": ["manage_events"],
  "Membership Coordinator": ["manage_members"],
  "Content Manager": ["manage_content", "manage_opportunities"],
  Auditor: ["view_finance_readonly", "view_audit_logs"],
};

export const ALL_ADMIN_ROLES: AdminRole[] = Object.keys(ROLE_PERMISSIONS);

export function hasPermission(role: AdminRole, permission: AdminPermission): boolean {
  if (ROLE_PERMISSIONS[role]) {
    return ROLE_PERMISSIONS[role].includes(permission);
  }
  // Custom created admin roles default to member/content oversight without settings/finance deletion unless granted
  return permission === "manage_members" || permission === "manage_content" || permission === "view_audit_logs";
}

export function hasGranularPermission(
  rolePermissionsMap: Record<string, GranularPermission[]> | undefined,
  role: string,
  action: GranularPermission
): boolean {
  const perms =
    rolePermissionsMap?.[role] ??
    DEFAULT_GRANULAR_ROLE_PERMISSIONS[role] ?? ["view"];
  return perms.includes(action);
}
