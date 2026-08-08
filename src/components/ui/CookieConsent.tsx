"use client";

import { useEffect, useState } from "react";

const CONSENT_KEY = "fgs-cookie-consent";

export type CookieConsentChoice = "accepted" | "rejected";

/** Read the stored consent choice (client-only; returns null during SSR/before hydration). */
export function getCookieConsent(): CookieConsentChoice | null {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(CONSENT_KEY);
  return v === "accepted" || v === "rejected" ? v : null;
}

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!getCookieConsent()) setVisible(true); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);

  const choose = (choice: CookieConsentChoice) => {
    try {
      window.localStorage.setItem(CONSENT_KEY, choice);
    } catch {}
    window.dispatchEvent(new Event("fgs-cookie-consent-change"));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Consentement aux cookies"
      className="fixed inset-x-0 bottom-0 z-[95] border-t border-border bg-surface/97 px-[18px] py-4 backdrop-blur-sm sm:px-[26px]"
      style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom,0px))" }}
    >
      <div className="mx-auto flex max-w-[1120px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[640px] text-[12px] leading-[1.6] text-muted-2">
          Ce site utilise des cookies essentiels à son fonctionnement (connexion, réservation)
          et, si vous l&apos;acceptez, des cookies de mesure d&apos;audience. Conformément au RGPD,
          votre choix est enregistré uniquement sur cet appareil et vous pouvez en changer à tout moment.
        </p>
        <div className="flex flex-none gap-2">
          <button
            onClick={() => choose("rejected")}
            className="border border-border-2 px-4 py-[9px] text-[11px] tracking-[0.12em] uppercase text-muted-2 hover:border-paper hover:text-paper"
          >
            Refuser
          </button>
          <button
            onClick={() => choose("accepted")}
            className="bg-paper px-4 py-[9px] text-[11px] tracking-[0.12em] uppercase text-ink hover:bg-rust hover:text-paper"
          >
            Accepter
          </button>
        </div>
      </div>
    </div>
  );
}
