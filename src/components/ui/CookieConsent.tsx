"use client";

import { useEffect, useState } from "react";

const CONSENT_KEY = "fgs-cookie-consent";

export type CookieConsentChoice = "acknowledged";

/**
 * Le site n'utilise que des cookies strictement nécessaires (session de
 * connexion). Selon la CNIL, ils ne demandent pas de consentement : ce
 * bandeau est donc purement informatif, avec un seul bouton « OK ».
 * Si un outil de mesure d'audience est ajouté un jour, il faudra revenir à
 * un vrai choix Accepter / Refuser AVANT de le charger.
 */
export function getCookieConsent(): CookieConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(CONSENT_KEY) ? "acknowledged" : null;
  } catch {
    return null;
  }
}

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!getCookieConsent()) setVisible(true); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);

  const dismiss = () => {
    try {
      window.localStorage.setItem(CONSENT_KEY, "acknowledged");
    } catch {}
    window.dispatchEvent(new Event("fgs-cookie-consent-change"));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Information sur les cookies"
      className="fixed inset-x-0 bottom-0 z-[95] border-t border-border bg-surface/97 px-[18px] py-4 backdrop-blur-sm sm:px-[26px]"
      style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom,0px))" }}
    >
      <div className="mx-auto flex max-w-[1120px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[640px] text-[12px] leading-[1.6] text-muted-2">
          Ce site utilise uniquement des cookies essentiels à son fonctionnement (connexion à
          l&apos;espace client). Aucun cookie publicitaire ni de mesure d&apos;audience n&apos;est déposé.
        </p>
        <div className="flex flex-none gap-2">
          <button
            onClick={dismiss}
            className="bg-paper px-5 py-[9px] text-[11px] tracking-[0.12em] uppercase text-ink hover:bg-rust hover:text-paper"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
