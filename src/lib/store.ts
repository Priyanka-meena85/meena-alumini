import fs from "fs";
import path from "path";
import { computeProfileCompletion, SEED_DATABASE } from "./seed-data";
import { DEFAULT_GRANULAR_ROLE_PERMISSIONS } from "./rbac";
import { PlatformDatabase, AdminRole, Member } from "./types";

export type StorageMode = "redis" | "file" | "ephemeral";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "platform-db.json");
const TMP_DB_FILE = "/tmp/eca-meena-platform-db.json";
const REDIS_KEY = "ecameena:platform-db:v1";

let memoryCache: PlatformDatabase | null = null;
let detectedReadOnlyFs = false;

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    "";
  if (url.trim() && token.trim()) {
    return { url: url.trim().replace(/\/+$/, ""), token: token.trim() };
  }
  return null;
}

export function getStorageMode(): StorageMode {
  if (getRedisConfig()) return "redis";
  if (detectedReadOnlyFs || process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV)) {
    return "ephemeral";
  }
  return "file";
}

function cloneSeed(): PlatformDatabase {
  return JSON.parse(JSON.stringify(SEED_DATABASE)) as PlatformDatabase;
}

export function hydrateDatabase(rawDb: Partial<PlatformDatabase>): PlatformDatabase {
  const seed = cloneSeed();
  const baseMembers = Array.isArray(rawDb.members) ? rawDb.members : seed.members;
  const existingIds = new Set(baseMembers.map((m) => m.id));
  // Ensure newly added SANGAM-2026 directory entries appear in existing persisted DBs
  const missingSeedMembers = seed.members.filter((m) => m.id.startsWith("SGM-") && !existingIds.has(m.id));
  const combinedMembers = [...baseMembers, ...missingSeedMembers];

  const members: Member[] = combinedMembers.map((m) => {
    const passing = m.passingYear || m.batchYear || "2026";
    const adm = m.admissionYear || String(Math.max(1994, Number(passing) - 4 || 2022));
    const hydrated: Member = {
      ...m,
      college: m.college || "GT ECA Meena Educational & Welfare Association",
      admissionYear: adm,
      passingYear: passing,
      batchYear: m.batchYear || passing,
      degree: m.degree || "B.Tech",
      mobileVerified: typeof m.mobileVerified === "boolean" ? m.mobileVerified : Boolean(m.phone?.trim()),
      emailVerified: typeof m.emailVerified === "boolean" ? m.emailVerified : Boolean(m.email?.trim()),
      history:
        Array.isArray(m.history) && m.history.length > 0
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

async function redisCommand(
  config: { url: string; token: string },
  command: unknown[]
): Promise<{ result?: unknown } | null> {
  try {
    const res = await fetch(config.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as { result?: unknown };
  } catch {
    return null;
  }
}

export async function readDatabase(): Promise<PlatformDatabase> {
  const redis = getRedisConfig();
  if (redis) {
    const res = await redisCommand(redis, ["GET", REDIS_KEY]);
    if (res && typeof res.result === "string" && res.result.trim()) {
      try {
        const parsed = hydrateDatabase(JSON.parse(res.result) as Partial<PlatformDatabase>);
        memoryCache = parsed;
        return parsed;
      } catch {
        // Fall through to seed if stored JSON is malformed
      }
    }
    const initial = memoryCache ?? cloneSeed();
    await redisCommand(redis, ["SET", REDIS_KEY, JSON.stringify(initial)]);
    memoryCache = initial;
    return initial;
  }

  if (getStorageMode() === "file") {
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
      detectedReadOnlyFs = true;
    }
  }

  if (memoryCache) {
    return memoryCache;
  }

  try {
    if (fs.existsSync(TMP_DB_FILE)) {
      const raw = fs.readFileSync(TMP_DB_FILE, "utf-8");
      const parsed = hydrateDatabase(JSON.parse(raw) as Partial<PlatformDatabase>);
      memoryCache = parsed;
      return parsed;
    }
  } catch {
    // Ignore /tmp read errors on Windows or restricted envs
  }

  memoryCache = cloneSeed();
  return memoryCache;
}

export async function writeDatabase(db: PlatformDatabase): Promise<void> {
  memoryCache = db;

  const redis = getRedisConfig();
  if (redis) {
    await redisCommand(redis, ["SET", REDIS_KEY, JSON.stringify(db)]);
    return;
  }

  if (getStorageMode() === "file") {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
      return;
    } catch {
      detectedReadOnlyFs = true;
    }
  }

  try {
    fs.writeFileSync(TMP_DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Fallback gracefully to in-memory cache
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
