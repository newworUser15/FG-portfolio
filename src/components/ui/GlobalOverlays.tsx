"use client";

import InfoModals from "./InfoModals";
import BookingModal from "./BookingModal";
import Toast from "./Toast";
import type { SessionUser } from "@/lib/auth/session";

export default function GlobalOverlays({ user }: { user: SessionUser | null }) {
  return (
    <>
      <InfoModals />
      <BookingModal user={user} />
      <Toast />
    </>
  );
}
