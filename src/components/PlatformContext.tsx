"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Language, PlatformDatabase } from "@/lib/types";
import { SEED_DATABASE } from "@/lib/seed-data";

interface ToastMessage {
  id: string;
  text: string;
}

interface PlatformContextValue {
  db: PlatformDatabase;
  isLoaded: boolean;
  language: Language;
  setLanguage: (lang: Language) => void;
  activeMemberId: string;
  setActiveMemberId: (id: string) => void;
  refreshDb: () => Promise<void>;
  mutatePlatform: (action: string, payload: Record<string, unknown>) => Promise<{ ok: boolean; data?: Record<string, unknown>; error?: string }>;
  notify: (text: string) => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<PlatformDatabase>(SEED_DATABASE);
  const [isLoaded, setIsLoaded] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [activeMemberId, setActiveMemberId] = useState<string>("ECAM-2026-0108");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshDb = useCallback(async () => {
    try {
      const res = await fetch("/api/platform", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as PlatformDatabase;
        setDb(json);
      }
    } catch {
      // Keep seed fallback if offline
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshDb();
  }, [refreshDb]);

  const mutatePlatform = useCallback(
    async (action: string, payload: Record<string, unknown>) => {
      try {
        const res = await fetch("/api/platform", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, payload }),
        });
        const json = (await res.json()) as Record<string, unknown>;
        if (!res.ok) {
          const msg = (json.error as string) || "Request failed";
          notify(msg);
          return { ok: false, error: msg };
        }
        if (json.db) {
          setDb(json.db as PlatformDatabase);
        }
        return { ok: true, data: json };
      } catch {
        notify("Network error while saving record.");
        return { ok: false, error: "Network error" };
      }
    },
    [notify]
  );

  return (
    <PlatformContext.Provider
      value={{
        db,
        isLoaded,
        language,
        setLanguage,
        activeMemberId,
        setActiveMemberId,
        refreshDb,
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
