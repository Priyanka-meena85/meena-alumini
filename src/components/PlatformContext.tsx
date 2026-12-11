"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { AdminRole, Language, Member, PlatformDatabase } from "@/lib/types";
import { SEED_DATABASE } from "@/lib/seed-data";
import {
  formatFirebaseAuthError,
  isFirebaseConfigured,
  sendFirebaseResetEmail,
  signInWithFirebaseEmail,
  signInWithGoogleGmail,
  signOutFirebaseClient,
  signUpWithFirebaseEmail,
} from "@/lib/firebase-client";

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
    secretOrOpts: string | { password?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  requestMemberOtp: (identifier: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  loginMemberWithOtp: (identifier: string, otp: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: (
    targetPortal: "member" | "admin"
  ) => Promise<{ ok: boolean; error?: string; session?: ClientSession; member?: Member; isNewMember?: boolean }>;
  signupMember: (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string; member?: Member }>;
  setMemberPassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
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

export function PlatformProvider({
  children,
  initialDb,
}: {
  children: React.ReactNode;
  initialDb?: PlatformDatabase;
}) {
  const seedOrInitial = initialDb ?? SEED_DATABASE;
  const [db, setDb] = useState<PlatformDatabase>(seedOrInitial);
  const [isLoaded, setIsLoaded] = useState(Boolean(initialDb));
  const [session, setSession] = useState<ClientSession>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [activeMemberId, setActiveMemberId] = useState<string>(
    seedOrInitial.members.find((m) => m.id === "SGM-2022-0449")?.id ??
      seedOrInitial.members[0]?.id ??
      "SGM-1998-0001"
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dbRef = useRef<PlatformDatabase>(seedOrInitial);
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

  const loginWithGoogle = useCallback(
    async (targetPortal: "member" | "admin") => {
      if (!isFirebaseConfigured()) {
        return {
          ok: false,
          error:
            "Firebase Google OAuth is not configured yet. Add NEXT_PUBLIC_FIREBASE_API_KEY, AUTH_DOMAIN, PROJECT_ID, and APP_ID to .env.local.",
        };
      }
      try {
        const googleAuth = await signInWithGoogleGmail();
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "firebase_oauth",
            idToken: googleAuth.idToken,
            targetPortal,
          }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          error?: string;
          session?: ClientSession;
          member?: Member;
          db?: PlatformDatabase;
          isNewMember?: boolean;
        };
        if (!res.ok || !json.ok) {
          await signOutFirebaseClient();
          return { ok: false, error: json.error || "Google OAuth authorization failed." };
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
        if (!json.db) {
          await refreshDb(nextSession);
        }
        return { ok: true, session: nextSession, member: json.member, isNewMember: json.isNewMember };
      } catch (err) {
        return { ok: false, error: formatFirebaseAuthError(err) };
      }
    },
    [applyDb, refreshDb]
  );

  const loginMember = useCallback(
    async (
      identifier: string,
      secretOrOpts: string | { password?: string }
    ) => {
      try {
        const password =
          typeof secretOrOpts === "string" ? secretOrOpts : secretOrOpts.password || "";
        const trimmedId = identifier.trim();

        // Try Firebase Email/Password sign-in when Firebase is configured and user entered an email
        if (isFirebaseConfigured() && trimmedId.includes("@") && password) {
          try {
            const fbCred = await signInWithFirebaseEmail(trimmedId, password);
            const fbRes = await fetch("/api/auth/session", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                mode: "firebase_oauth",
                idToken: fbCred.idToken,
                targetPortal: "member",
                passwordForLocalSync: password,
              }),
            });
            const fbJson = (await fbRes.json()) as {
              ok?: boolean;
              error?: string;
              session?: ClientSession;
              db?: PlatformDatabase;
            };
            if (fbRes.ok && fbJson.ok) {
              if (fbJson.db) {
                hasMutatedLocalRef.current = true;
                applyDb(fbJson.db, undefined, true);
              }
              const nextSession = fbJson.session ?? null;
              setSession(nextSession);
              setSessionLoaded(true);
              if (nextSession?.kind === "member") {
                setActiveMemberId(nextSession.memberId);
              }
              return { ok: true };
            }
          } catch {
            // Fall through to local scrypt credential check (for accounts created before Firebase config)
          }
        }

        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "member_login", identifier: trimmedId, password }),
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
    [applyDb, refreshDb]
  );

  const requestMemberOtp = useCallback(async (identifier: string) => {
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "member_otp_request", identifier: identifier.trim() }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !json.ok) {
        return { ok: false, error: json.error || "Could not send OTP." };
      }
      return { ok: true, message: json.message };
    } catch {
      return { ok: false, error: "Network error while requesting OTP." };
    }
  }, []);

  const loginMemberWithOtp = useCallback(
    async (identifier: string, otp: string) => {
      try {
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "member_login_otp", identifier: identifier.trim(), otp: otp.trim() }),
        });
        const json = (await res.json()) as { ok?: boolean; error?: string; session?: ClientSession };
        if (!res.ok || !json.ok) {
          return { ok: false, error: json.error || "OTP sign-in failed." };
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
        return { ok: false, error: "Network error during OTP sign-in." };
      }
    },
    [refreshDb]
  );

  const signupMember = useCallback(
    async (payload: Record<string, unknown>) => {
      try {
        let firebaseIdToken: string | undefined;
        const email = typeof payload.email === "string" ? payload.email.trim() : "";
        const password = typeof payload.password === "string" ? payload.password : "";
        const fullName = typeof payload.fullName === "string" ? payload.fullName.trim() : "";

        if (isFirebaseConfigured() && email && password.length >= 6) {
          try {
            const fbUser = await signUpWithFirebaseEmail(email, password, fullName);
            firebaseIdToken = fbUser.idToken;
          } catch (fbErr) {
            return { ok: false, error: formatFirebaseAuthError(fbErr) };
          }
        }

        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "member_signup",
            ...payload,
            ...(firebaseIdToken ? { firebaseIdToken } : {}),
          }),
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

  const setMemberPassword = useCallback(async (newPassword: string) => {
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "member_set_password", newPassword }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        return { ok: false, error: json.error || "Could not update password." };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error while saving password." };
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!isFirebaseConfigured()) {
      return {
        ok: false,
        error: "Password reset emails require Firebase Auth configuration in .env.local.",
      };
    }
    try {
      await sendFirebaseResetEmail(email);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: formatFirebaseAuthError(err) };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await Promise.all([
        fetch("/api/auth/session", { method: "DELETE" }),
        signOutFirebaseClient(),
      ]);
    } finally {
      setSession(null);
      await refreshDb(null);
      notify("Signed out securely.");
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
        requestMemberOtp,
        loginMemberWithOtp,
        loginWithGoogle,
        signupMember,
        setMemberPassword,
        sendPasswordReset,
        logout,
        mutatePlatform,
        notify,
      }}
    >
      {children}
      {/* Toast Notifications strictly in Navy, Ivory, and Gold */}
      <div className="no-print fixed bottom-36 md:bottom-24 right-3 sm:right-5 z-50 flex flex-col gap-2 max-w-[calc(100vw-1.5rem)] sm:max-w-sm">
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
