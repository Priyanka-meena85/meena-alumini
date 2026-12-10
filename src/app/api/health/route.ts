import { NextResponse } from "next/server";
import { getStorageMode, readDatabase } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDatabase();
  const storageMode = getStorageMode();
  return NextResponse.json(
    {
      ok: true,
      service: "gt-eca-meena-platform",
      storageMode,
      dbVersion: db.dbVersion ?? 1,
      memberCount: db.members.length,
      pitchesCount: db.pitches?.length ?? 0,
      scholarshipsCount: db.scholarships.length,
      scaleArchitecture: "sharded-redis-400-per-shard + postgres-ddl-ready",
      timestamp: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
