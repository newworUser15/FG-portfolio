"use client";

import Link from "next/link";
import { useUi } from "./ui/UiProvider";
import { logoutAction } from "@/lib/actions/auth";
import type { SessionUser } from "@/lib/auth/session";

const navItemStyle =
  "cursor-pointer whitespace-nowrap flex items-center px-2 py-3 text-[#ADA79B] hover:text-paper transition-colors";

/**
 * Le « o » de « Studio » posé dans l'objectif d'un appareil photo plein,
 * légèrement incliné, dessiné derrière la lettre. Couleur : rouille du site.
 *
 * Repères (unités du viewBox 32×26, 1 unité = 0.0577em) : l'objectif est
 * centré en (10, 15), aligné sur le centre du « o » (~0.31em, ~0.6em).
 */
const CAM_UNIT = 0.0577; // em par unité
function CameraO() {
  const lensX = 10 * CAM_UNIT, lensY = 15 * CAM_UNIT;
  return (
    <span
      className="relative inline-block"
      style={{ marginLeft: "0.16em", marginRight: "0.75em", lineHeight: 1 }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 32 26"
        className="pointer-events-none absolute"
        style={{
          width: `${32 * CAM_UNIT}em`,
          height: `${26 * CAM_UNIT}em`,
          left: `${0.31 - lensX}em`,
          top: `${0.6 - lensY}em`,
          transform: "rotate(-12deg)",
          transformOrigin: `${lensX}em ${lensY}em`,
          color: "#B05E3B",
        }}
      >
        {/* bosse du viseur */}
        <path d="M8.5 7 10.6 3.2h6.8L19.5 7Z" fill="currentColor" />
        {/* boîtier */}
        <rect x="1.5" y="6" width="29" height="18" rx="3.2" fill="currentColor" />
        {/* objectif : disque sombre derrière le « o » */}
        <circle cx="10" cy="15" r="6.6" fill="#0F0E0C" />
        <circle cx="10" cy="15" r="6.6" fill="none" stroke="#F2EEE6" strokeOpacity="0.35" strokeWidth="0.8" />
        {/* flash */}
        <rect x="23" y="9" width="4.2" height="2.6" rx="0.8" fill="#0F0E0C" fillOpacity="0.55" />
      </svg>
      <span className="relative">o</span>
    </span>
  );
}

// Vide le cache du service worker à la déconnexion (sécurité sur appareil partagé).
function clearOfflineCache() {
  try {
    navigator.serviceWorker?.controller?.postMessage("fgs-clear-cache");
  } catch {}
}

export default function Header({ user }: { user: SessionUser | null }) {
  const { menuOpen, toggleMenu, closeMenu, openInfo, openBooking } = useUi();
  const isAdmin = user?.role === "admin";
  const isClient = !!user;

  return (
    <>
      <header className="sticky top-0 z-50 flex items-center justify-between gap-3 border-b border-border bg-ink/[0.82] px-4 py-[13px] backdrop-blur-md">
        <Link href="/" className="flex flex-none min-w-0 items-baseline gap-[9px]">
          <span className="whitespace-nowrap text-[clamp(12px,3.4vw,15px)] font-semibold tracking-[0.24em]">
            <span className="sr-only">FG-Studio</span>
            <span aria-hidden="true">
              FG-Studi
              <CameraO />
            </span>
          </span>
          <span className="fgs-tagline hidden whitespace-nowrap text-[9px] tracking-[0.3em] text-muted">
            AUTOUR D&apos;UN CLICHÉ
          </span>
        </Link>

        <nav className="fgs-desktop-nav hidden max-w-[70%] flex-none items-stretch gap-1 overflow-x-auto text-[11px] tracking-[0.16em] uppercase">
          <Link href="/" className={navItemStyle}>Travail</Link>
          <button onClick={() => openInfo("about")} className={navItemStyle}>À propos</button>
          <button onClick={openBooking} className={navItemStyle}>Réserver</button>
          {isClient && <Link href="/client" className={navItemStyle}>Client</Link>}
          {isClient && <Link href="/account" className={navItemStyle}>Mon compte</Link>}
          {isAdmin && <Link href="/admin" className={navItemStyle}>Admin</Link>}
          {user ? (
            <form action={logoutAction} onSubmit={clearOfflineCache}>
              <button type="submit" className={navItemStyle}>Déconnexion</button>
            </form>
          ) : (
            <Link href="/login" className="flex items-center whitespace-nowrap px-2 py-3 text-rust">
              Connexion client
            </Link>
          )}
        </nav>

        <button
          onClick={toggleMenu}
          aria-label="Menu"
          className="fgs-burger flex h-11 w-11 flex-none flex-col items-center justify-center gap-[5px] border-none bg-transparent"
        >
          <span className="block h-[2px] w-[22px] bg-paper" />
          <span className="block h-[2px] w-[22px] bg-paper" />
          <span className="block h-[2px] w-[22px] bg-paper" />
        </button>
      </header>

      {menuOpen && (
        <>
          <div onClick={closeMenu} className="fixed inset-0 z-49 bg-black/40" style={{ zIndex: 49 }} />
          <nav
            className="fixed top-0 right-0 z-50 flex h-dvh w-[min(78vw,320px)] flex-col gap-1 border-l border-border bg-surface-3 px-6 pb-6"
            style={{ paddingTop: "calc(env(safe-area-inset-top,0px) + 70px)" }}
          >
            <Link href="/" onClick={closeMenu} className="border-b border-border py-[14px] text-[15px] tracking-[0.06em]">Travail</Link>
            <button onClick={() => openInfo("about")} className="border-b border-border py-[14px] text-left text-[15px] tracking-[0.06em]">À propos</button>
            <button onClick={openBooking} className="border-b border-border py-[14px] text-left text-[15px] tracking-[0.06em]">Réserver</button>
            {isClient && <Link href="/client" onClick={closeMenu} className="border-b border-border py-[14px] text-[15px] tracking-[0.06em]">Client</Link>}
            {isClient && <Link href="/account" onClick={closeMenu} className="border-b border-border py-[14px] text-[15px] tracking-[0.06em]">Mon compte</Link>}
            {isAdmin && <Link href="/admin" onClick={closeMenu} className="border-b border-border py-[14px] text-[15px] tracking-[0.06em]">Admin</Link>}
            {user ? (
              <form action={logoutAction} onSubmit={clearOfflineCache}>
                <button type="submit" className="w-full border-b border-border py-[14px] text-left text-[15px] tracking-[0.06em]">Déconnexion</button>
              </form>
            ) : (
              <Link href="/login" onClick={closeMenu} className="border-b border-border py-[14px] text-[15px] tracking-[0.06em] text-rust">Connexion client</Link>
            )}
          </nav>
        </>
      )}
    </>
  );
}
