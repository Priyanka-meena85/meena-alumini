import fs from "fs";
import path from "path";
import { computeProfileCompletion, SEED_DATABASE } from "./seed-data";
import { DEFAULT_GRANULAR_ROLE_PERMISSIONS } from "./rbac";
import { PlatformDatabase, AdminRole, Member } from "./types";

export type StorageMode = "redis" | "file" | "ephemeral";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "platform-db.json");
const TMP_DB_FILE = "/tmp/eca-meena-platform-db.json";

const LEGACY_REDIS_KEY = "ecameena:platform-db:v1";
const REDIS_META_KEY = "ecameena:v2:meta";
const REDIS_SHARD_PREFIX = "ecameena:v2:members:";
const SHARD_SIZE = 400; // Supports 10,000+ members across ~25 compact Redis shards
const MEMORY_CACHE_TTL_MS = 4000;

let memoryCache: PlatformDatabase | null = null;
let memoryCacheAt = 0;
let detectedReadOnlyFs = false;
let writeChain: Promise<void> = Promise.resolve();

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
      phoneVisibility: m.phoneVisibility === "public" ? "public" : "on_request",
      emailVisibility: m.emailVisibility === "public" ? "public" : "on_request",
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
    dbVersion: typeof rawDb.dbVersion === "number" ? rawDb.dbVersion : 1,
    members,
    pitches: Array.isArray(rawDb.pitches) ? rawDb.pitches : seed.pitches,
    polls: Array.isArray(rawDb.polls) ? rawDb.polls : seed.polls,
    opportunities: (Array.isArray(rawDb.opportunities) ? rawDb.opportunities : seed.opportunities).map((o) => ({
      ...o,
      interests: Array.isArray(o.interests) ? o.interests : [],
    })),
    helpRequests: Array.isArray(rawDb.helpRequests) ? rawDb.helpRequests : seed.helpRequests,
    bloodRequests: Array.isArray(rawDb.bloodRequests) ? rawDb.bloodRequests : seed.bloodRequests,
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

async function readShardedFromRedis(config: { url: string; token: string }): Promise<PlatformDatabase | null> {
  const metaRes = await redisCommand(config, ["GET", REDIS_META_KEY]);
  if (metaRes && typeof metaRes.result === "string" && metaRes.result.trim()) {
    try {
      const meta = JSON.parse(metaRes.result) as Partial<PlatformDatabase> & { shardCount?: number };
      const shardCount = typeof meta.shardCount === "number" ? meta.shardCount : 0;
      let members: Member[] = [];
      if (shardCount > 0) {
        const shardKeys = Array.from({ length: shardCount }, (_, i) => `${REDIS_SHARD_PREFIX}${i}`);
        const shardsRes = await redisCommand(config, ["MGET", ...shardKeys]);
        if (shardsRes && Array.isArray(shardsRes.result)) {
          for (const chunk of shardsRes.result) {
            if (typeof chunk === "string" && chunk.trim()) {
              members = members.concat(JSON.parse(chunk) as Member[]);
            }
          }
        }
      }
      return hydrateDatabase({ ...meta, members });
    } catch {
      // Fallback to legacy key below if shard is corrupted
    }
  }

  const legacyRes = await redisCommand(config, ["GET", LEGACY_REDIS_KEY]);
  if (legacyRes && typeof legacyRes.result === "string" && legacyRes.result.trim()) {
    try {
      return hydrateDatabase(JSON.parse(legacyRes.result) as Partial<PlatformDatabase>);
    } catch {
      return null;
    }
  }
  return null;
}

async function writeShardedToRedis(
  config: { url: string; token: string },
  db: PlatformDatabase
): Promise<void> {
  const { members, ...metaRest } = db;
  const shardCount = Math.ceil(members.length / SHARD_SIZE);
  const kvPairs: string[] = [];

  for (let i = 0; i < shardCount; i += 1) {
    const slice = members.slice(i * SHARD_SIZE, (i + 1) * SHARD_SIZE);
    kvPairs.push(`${REDIS_SHARD_PREFIX}${i}`, JSON.stringify(slice));
  }
  kvPairs.push(REDIS_META_KEY, JSON.stringify({ ...metaRest, shardCount }));
  await redisCommand(config, ["MSET", ...kvPairs]);
}

export async function readDatabase(): Promise<PlatformDatabase> {
  const redis = getRedisConfig();
  if (redis) {
    if (memoryCache && Date.now() - memoryCacheAt < MEMORY_CACHE_TTL_MS) {
      return memoryCache;
    }
    const loaded = await readShardedFromRedis(redis);
    if (loaded) {
      memoryCache = loaded;
      memoryCacheAt = Date.now();
      return loaded;
    }
    const initial = memoryCache ?? cloneSeed();
    await writeShardedToRedis(redis, initial);
    memoryCache = initial;
    memoryCacheAt = Date.now();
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
        memoryCacheAt = Date.now();
        return initial;
      }
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = hydrateDatabase(JSON.parse(raw) as Partial<PlatformDatabase>);
      memoryCache = parsed;
      memoryCacheAt = Date.now();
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
      memoryCacheAt = Date.now();
      return parsed;
    }
  } catch {
    // Ignore /tmp read errors on Windows or restricted envs
  }

  memoryCache = cloneSeed();
  memoryCacheAt = Date.now();
  return memoryCache;
}

export async function writeDatabase(db: PlatformDatabase): Promise<void> {
  db.dbVersion = (db.dbVersion ?? 1) + 1;
  memoryCache = db;
  memoryCacheAt = Date.now();

  const runPersist = async () => {
    const redis = getRedisConfig();
    if (redis) {
      await writeShardedToRedis(redis, db);
      return;
    }

    if (getStorageMode() === "file") {
      try {
        if (!fs.existsSync(DATA_DIR)) {
          fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        const tempFile = `${DB_FILE}.tmp`;
        fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), "utf-8");
        fs.renameSync(tempFile, DB_FILE);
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
  };

  writeChain = writeChain.then(runPersist, runPersist);
  await writeChain;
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
