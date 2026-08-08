"use client";

import { useEffect, useState } from "react";
import { getCookieConsent } from "./CookieConsent";

type BeforeInstallPromptEvent = Event & {
  prompt: () => void;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  // Lifted above the RGPD banner while it's still showing, so the two never overlap.
  const [aboveConsentBar, setAboveConsentBar] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    try {
      if (window.matchMedia("(display-mode: standalone)").matches) setInstalled(true); // eslint-disable-line react-hooks/set-state-in-effect
    } catch {}
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    setAboveConsentBar(!getCookieConsent());
    const onConsentChange = () => setAboveConsentBar(false);
    window.addEventListener("fgs-cookie-consent-change", onConsentChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("fgs-cookie-consent-change", onConsentChange);
    };
  }, []);

  if (!deferred || installed) return null;

  return (
    <button
      onClick={async () => {
        deferred.prompt();
        try {
          await deferred.userChoice;
        } finally {
          setDeferred(null);
        }
      }}
      className="fixed z-[90] flex items-center gap-1.5 border border-border-2 bg-surface/90 px-3 py-2 text-[10px] tracking-[0.1em] uppercase text-muted-2 shadow-[0_4px_14px_rgba(0,0,0,0.22)] backdrop-blur-sm transition-colors hover:border-paper hover:text-paper"
      style={{
        right: "max(18px, env(safe-area-inset-right,0px))",
        bottom: aboveConsentBar
          ? "max(88px, calc(env(safe-area-inset-bottom, 0px) + 78px))"
          : "max(18px, env(safe-area-inset-bottom,0px))",
        transition: "bottom 0.2s ease",
      }}
    >
      ↓ Installer l&apos;app
    </button>
  );
}
