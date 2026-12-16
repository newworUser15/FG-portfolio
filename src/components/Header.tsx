"use client";

import Link from "next/link";
import { useUi } from "./ui/UiProvider";
import { logoutAction } from "@/lib/actions/auth";
import type { SessionUser } from "@/lib/auth/session";

const navItemStyle =
  "cursor-pointer whitespace-nowrap flex items-center px-2 py-3 text-[#ADA79B] hover:text-paper transition-colors";

/**
 * Le « o » de « Studio », avec un appareil photo dessiné derrière :
 * la lettre reste visible et fait office d'objectif. Même couleur que le
 * texte (currentColor), taille liée à la police.
 */
function CameraO() {
  return (
    <span
      className="relative inline-block"
      style={{ marginLeft: "0.34em", marginRight: "0.2em", lineHeight: 1 }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 20"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
        className="pointer-events-none absolute"
        style={{ width: "1.2em", height: "1em", left: "calc(0.31em - 0.6em)", top: "0em", opacity: 0.6 }}
      >
        <path d="M8 5.5 9.6 2.8h4.8L16 5.5" />
        <rect x="1.6" y="5.5" width="20.8" height="12.9" rx="2.6" />
        <circle cx="18.6" cy="8.6" r="0.9" fill="currentColor" stroke="none" />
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
