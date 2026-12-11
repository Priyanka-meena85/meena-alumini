"use client";

import React, { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    const wasDismissed = window.sessionStorage.getItem("ecameena_pwa_dismissed") === "1";
    if (!wasDismissed) {
      setDismissed(false);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setDismissed(false);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setDismissed(true);
  };

  return (
    <div className="no-print fixed bottom-20 md:bottom-5 left-3 sm:left-5 z-40 max-w-xs rounded-xl bg-navy text-ivory border border-gold shadow-xl p-3.5 flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-gold">Install ECA Meena App</p>
        <p className="text-[11px] text-ivory/80 leading-snug mt-0.5">
          Keep your QR Digital ID Card &amp; scholarships one tap away.
        </p>
      </div>
      <button
        type="button"
        onClick={() => void handleInstall()}
        className="btn-gold px-3 py-1.5 rounded-lg text-[11px] inline-flex items-center gap-1 shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        Install
      </button>
      <button
        type="button"
        onClick={() => {
          window.sessionStorage.setItem("ecameena_pwa_dismissed", "1");
          setDismissed(true);
        }}
        className="p-1 text-ivory/70 hover:text-gold cursor-pointer"
        aria-label="Dismiss install prompt"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
