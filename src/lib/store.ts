import fs from "fs";
import path from "path";
import { computeProfileCompletion, SEED_DATABASE } from "./seed-data";
import { DEFAULT_GRANULAR_ROLE_PERMISSIONS } from "./rbac";
import { PlatformDatabase, AdminRole, Member } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "platform-db.json");
const TMP_DB_FILE = "/tmp/eca-meena-platform-db.json";

let memoryCache: PlatformDatabase | null = null;

function cloneSeed(): PlatformDatabase {
  return JSON.parse(JSON.stringify(SEED_DATABASE)) as PlatformDatabase;
}

function hydrateDatabase(rawDb: Partial<PlatformDatabase>): PlatformDatabase {
  const seed = cloneSeed();
  const members: Member[] = (rawDb.members ?? seed.members).map((m) => {
    const passing = m.passingYear || m.batchYear || "2026";
    const adm = m.admissionYear || String(Math.max(1996, Number(passing) - 4 || 2022));
    const hydrated: Member = {
      ...m,
      college: m.college || "Engineering College Ajmer",
      admissionYear: adm,
      passingYear: passing,
      batchYear: m.batchYear || passing,
      degree: m.degree || "B.Tech",
      mobileVerified: typeof m.mobileVerified === "boolean" ? m.mobileVerified : true,
      emailVerified: typeof m.emailVerified === "boolean" ? m.emailVerified : true,
      history: Array.isArray(m.history) && m.history.length > 0
        ? m.history
        : [{ timestamp: `${m.joinedDate} 10:00 IST`, actor: "System", action: `Enrolled (${m.status})` }],
      profileCompletion: 0,
    };
    hydrated.profileCompletion = computeProfileCompletion(hydrated);
    return hydrated;
  });

  return {
    ...seed,
    ...rawDb,
    members,
    expenses: rawDb.expenses ?? seed.expenses,
    notifications: rawDb.notifications ?? seed.notifications,
    complaints: rawDb.complaints ?? seed.complaints,
    rolePermissions: rawDb.rolePermissions ?? { ...DEFAULT_GRANULAR_ROLE_PERMISSIONS },
  };
}

export function readDatabase(): PlatformDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const initial = cloneSeed();
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf-8");
      memoryCache = initial;
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = hydrateDatabase(JSON.parse(raw) as Partial<PlatformDatabase>);
    memoryCache = parsed;
    return parsed;
  } catch {
    try {
      if (fs.existsSync(TMP_DB_FILE)) {
        const raw = fs.readFileSync(TMP_DB_FILE, "utf-8");
        const parsed = hydrateDatabase(JSON.parse(raw) as Partial<PlatformDatabase>);
        memoryCache = parsed;
        return parsed;
      }
    } catch {
      // ignore /tmp read errors on Windows or restricted envs
    }
    if (!memoryCache) {
      memoryCache = cloneSeed();
    }
    return memoryCache;
  }
}

export function writeDatabase(db: PlatformDatabase): void {
  memoryCache = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    try {
      fs.writeFileSync(TMP_DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    } catch {
      // Fallback gracefully to in-memory cache
    }
  }
}

export function nowIstString(): string {
  return (
    new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }) + " IST"
  );
}

export function appendAuditLog(
  db: PlatformDatabase,
  actorName: string,
  actorRole: AdminRole,
  action: string,
  target: string
): void {
  db.auditLogs.unshift({
    id: `AUD-${Date.now().toString().slice(-5)}`,
    actorName,
    actorRole,
    action,
    target,
    timestamp: nowIstString(),
  });
}

export function pushNotification(
  db: PlatformDatabase,
  recipientTarget: string,
  title: string,
  message: string,
  channel: "In-App" | "Email" | "OTP / SMS" = "In-App"
): void {
  db.notifications.unshift({
    id: `NTF-${Date.now().toString().slice(-5)}`,
    recipientTarget,
    title,
    message,
    channel,
    createdAt: nowIstString(),
    read: false,
  });
}
