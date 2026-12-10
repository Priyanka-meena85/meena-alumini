"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { AdminRole, Language, Member, PlatformDatabase } from "@/lib/types";
import { SEED_DATABASE } from "@/lib/seed-data";

const LOCAL_STORAGE_DB_KEY = "ecameena_platform_db_v2";

type StorageMode = "redis" | "file" | "ephemeral";

export type ClientSession =
  | { kind: "admin"; role: AdminRole; actorName: string; exp?: number }
  | { kind: "member"; memberId: string; fullName: string; exp?: number }
  | null;

interface ToastMessage {
  id: string;
  text: string;
}

interface PlatformContextValue {
  db: PlatformDatabase;
  isLoaded: boolean;
  session: ClientSession;
  sessionLoaded: boolean;
  language: Language;
  setLanguage: (lang: Language) => void;
  activeMemberId: string;
  setActiveMemberId: (id: string) => void;
  refreshDb: () => Promise<void>;
  refreshSession: () => Promise<ClientSession>;
  loginAdmin: (
    role: AdminRole,
    actorName: string,
    passcode: string,
    mfaCode?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginMember: (
    identifier: string,
    secretOrOpts: string | { password?: string; otp?: string; newPassword?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  signupMember: (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string; member?: Member }>;
  logout: () => Promise<void>;
  mutatePlatform: (action: string, payload: Record<string, unknown>) => Promise<{ ok: boolean; data?: Record<string, unknown>; error?: string }>;
  notify: (text: string) => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

function mergeSeedMembers(members: Member[]): Member[] {
  const existingIds = new Set(members.map((m) => m.id));
  const missing = SEED_DATABASE.members.filter((m) => !existingIds.has(m.id));
  return missing.length > 0 ? [...members, ...missing] : members;
}

function readLocalSnapshot(): PlatformDatabase | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_DB_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlatformDatabase>;
    if (Array.isArray(parsed.members) && Array.isArray(parsed.scholarships)) {
      return {
        ...SEED_DATABASE,
        ...parsed,
        members: mergeSeedMembers(parsed.members as Member[]),
      } as PlatformDatabase;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function writeLocalSnapshot(nextDb: PlatformDatabase): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_DB_KEY, JSON.stringify(nextDb));
  } catch {
    // Ignore quota/storage errors
  }
}

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<PlatformDatabase>(SEED_DATABASE);
  const [isLoaded, setIsLoaded] = useState(false);
  const [session, setSession] = useState<ClientSession>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [activeMemberId, setActiveMemberId] = useState<string>(
    SEED_DATABASE.members.find((m) => m.id === "SGM-2022-0449")?.id ??
      SEED_DATABASE.members[0]?.id ??
      "SGM-1998-0001"
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dbRef = useRef<PlatformDatabase>(SEED_DATABASE);
  const storageModeRef = useRef<StorageMode>("file");
  const hasMutatedLocalRef = useRef(false);

  const applyDb = useCallback((nextDb: PlatformDatabase, mode?: StorageMode, persistLocal = false) => {
    dbRef.current = nextDb;
    setDb(nextDb);
    if (persistLocal && (mode ?? storageModeRef.current) === "ephemeral") {
      writeLocalSnapshot(nextDb);
    }
  }, []);

  const notify = useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshSession = useCallback(async (): Promise<ClientSession> => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as { authenticated?: boolean; session?: ClientSession };
        const nextSession = json.authenticated ? (json.session ?? null) : null;
        setSession(nextSession);
        if (nextSession?.kind === "member") {
          setActiveMemberId(nextSession.memberId);
        }
        return nextSession;
      }
    } catch {
      // Ignore network errors
    } finally {
      setSessionLoaded(true);
    }
    return null;
  }, []);

  const refreshDb = useCallback(async (activeSession?: ClientSession) => {
    try {
      const res = await fetch("/api/platform", { cache: "no-store" });
      if (res.ok) {
        const headerMode = res.headers.get("X-Platform-Storage") as StorageMode | null;
        const mode: StorageMode =
          headerMode === "redis" || headerMode === "file" || headerMode === "ephemeral"
            ? headerMode
            : "file";
        storageModeRef.current = mode;

        const serverDb = (await res.json()) as PlatformDatabase;
        if (mode === "ephemeral") {
          const localSaved = readLocalSnapshot();
          const hasMaskedMembers = localSaved?.members?.some((m) => m.email === "masked@ecameena.org");
          if (
            localSaved &&
            (hasMutatedLocalRef.current || (activeSession?.kind !== "admin" && !hasMaskedMembers))
          ) {
            applyDb(localSaved, mode, false);
          } else {
            applyDb(serverDb, mode, false);
          }
        } else {
          applyDb(serverDb, mode, false);
        }
      }
    } catch {
      const localSaved = readLocalSnapshot();
      if (localSaved) {
        applyDb(localSaved, "ephemeral", false);
      }
    } finally {
      setIsLoaded(true);
    }
  }, [applyDb]);

  useEffect(() => {
    void (async () => {
      const currentSession = await refreshSession();
      await refreshDb(currentSession);
    })();
  }, [refreshDb, refreshSession]);

  const loginAdmin = useCallback(
    async (role: AdminRole, actorName: string, passcode: string, mfaCode?: string) => {
      try {
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "admin_login", role, actorName, passcode, mfaCode }),
        });
        const json = (await res.json()) as { ok?: boolean; error?: string; session?: ClientSession };
        if (!res.ok || !json.ok) {
          return { ok: false, error: json.error || "Sign-in failed." };
        }
        const nextSession = json.session ?? null;
        setSession(nextSession);
        setSessionLoaded(true);
        await refreshDb(nextSession);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error during sign-in." };
      }
    },
    [refreshDb]
  );

  const loginMember = useCallback(
    async (
      identifier: string,
      secretOrOpts: string | { password?: string; otp?: string; newPassword?: string }
    ) => {
      try {
        const bodyPayload =
          typeof secretOrOpts === "string"
            ? { mode: "member_login", identifier, otp: secretOrOpts }
            : { mode: "member_login", identifier, ...secretOrOpts };
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyPayload),
        });
        const json = (await res.json()) as { ok?: boolean; error?: string; session?: ClientSession };
        if (!res.ok || !json.ok) {
          return { ok: false, error: json.error || "Sign-in failed." };
        }
        const nextSession = json.session ?? null;
        setSession(nextSession);
        setSessionLoaded(true);
        if (nextSession?.kind === "member") {
          setActiveMemberId(nextSession.memberId);
        }
        await refreshDb(nextSession);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error during sign-in." };
      }
    },
    [refreshDb]
  );

  const signupMember = useCallback(
    async (payload: Record<string, unknown>) => {
      try {
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "member_signup", ...payload }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          error?: string;
          session?: ClientSession;
          member?: Member;
          db?: PlatformDatabase;
        };
        if (!res.ok || !json.ok) {
          return { ok: false, error: json.error || "Account creation failed." };
        }
        if (json.db) {
          hasMutatedLocalRef.current = true;
          applyDb(json.db, undefined, true);
        }
        const nextSession = json.session ?? null;
        setSession(nextSession);
        setSessionLoaded(true);
        if (nextSession?.kind === "member") {
          setActiveMemberId(nextSession.memberId);
        }
        return { ok: true, member: json.member };
      } catch {
        return { ok: false, error: "Network error during account creation." };
      }
    },
    [applyDb]
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } finally {
      setSession(null);
      await refreshDb(null);
      notify("Signed out of session.");
    }
  }, [notify, refreshDb]);

  const mutatePlatform = useCallback(
    async (action: string, payload: Record<string, unknown>) => {
      try {
        const requestBody: Record<string, unknown> = { action, payload };
        if (storageModeRef.current === "ephemeral") {
          requestBody.clientDb = dbRef.current;
        }
        const res = await fetch("/api/platform", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });
        const headerMode = res.headers.get("X-Platform-Storage") as StorageMode | null;
        if (headerMode === "redis" || headerMode === "file" || headerMode === "ephemeral") {
          storageModeRef.current = headerMode;
        }
        const json = (await res.json()) as Record<string, unknown>;
        if (!res.ok) {
          const msg = (json.error as string) || "Request failed";
          notify(msg);
          return { ok: false, error: msg };
        }
        if (json.db) {
          hasMutatedLocalRef.current = true;
          applyDb(json.db as PlatformDatabase, undefined, true);
        }
        if (action === "register_member") {
          await refreshSession();
        }
        return { ok: true, data: json };
      } catch {
        notify("Network error while saving record.");
        return { ok: false, error: "Network error" };
      }
    },
    [applyDb, notify, refreshSession]
  );

  return (
    <PlatformContext.Provider
      value={{
        db,
        isLoaded,
        session,
        sessionLoaded,
        language,
        setLanguage,
        activeMemberId,
        setActiveMemberId,
        refreshDb,
        refreshSession,
        loginAdmin,
        loginMember,
        signupMember,
        logout,
        mutatePlatform,
        notify,
      }}
    >
      {children}
      {/* Toast Notifications strictly in Navy, Ivory, and Gold */}
      <div className="no-print fixed bottom-24 right-5 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="bg-navy text-ivory border border-gold/60 shadow-lg px-4 py-3 rounded-lg text-sm flex items-center gap-2.5"
          >
            <span className="h-2 w-2 rounded-full bg-gold shrink-0" />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error("usePlatform must be used within PlatformProvider");
  }
  return ctx;
}
