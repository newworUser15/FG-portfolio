"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => void;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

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
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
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
      className="fixed z-[90] bg-paper px-[18px] py-[13px] text-[11px] tracking-[0.16em] uppercase text-ink shadow-[0_8px_30px_rgba(0,0,0,0.28)] hover:bg-rust"
      style={{
        right: "max(18px, env(safe-area-inset-right,0px))",
        bottom: "max(18px, env(safe-area-inset-bottom,0px))",
      }}
    >
      ↓ Installer l&apos;app
    </button>
  );
}
