"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

export type InfoModal = "about" | "services" | "contact" | null;

type UiState = {
  menuOpen: boolean;
  toggleMenu: () => void;
  closeMenu: () => void;
  infoModal: InfoModal;
  openInfo: (which: Exclude<InfoModal, null>) => void;
  closeInfo: () => void;
  bookingOpen: boolean;
  openBooking: () => void;
  closeBooking: () => void;
  toast: string;
  showToast: (msg: string) => void;
};

const UiContext = createContext<UiState | null>(null);

export function UiProvider({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<InfoModal>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2400);
  }, []);

  const value = useMemo<UiState>(
    () => ({
      menuOpen,
      toggleMenu: () => setMenuOpen((v) => !v),
      closeMenu: () => setMenuOpen(false),
      infoModal,
      openInfo: (which) => {
        setMenuOpen(false);
        setInfoModal(which);
      },
      closeInfo: () => setInfoModal(null),
      bookingOpen,
      openBooking: () => {
        setMenuOpen(false);
        setInfoModal(null);
        setBookingOpen(true);
      },
      closeBooking: () => setBookingOpen(false),
      toast,
      showToast,
    }),
    [menuOpen, infoModal, bookingOpen, toast, showToast]
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi(): UiState {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("useUi must be used within <UiProvider>");
  return ctx;
}
