"use client";

import InfoModals from "./InfoModals";
import BookingModal from "./BookingModal";
import Toast from "./Toast";
import type { SessionUser } from "@/lib/auth/session";
import type { SiteContent } from "@/lib/site-content";

export default function GlobalOverlays({ user, content }: { user: SessionUser | null; content: SiteContent }) {
  return (
    <>
      <InfoModals content={content} />
      <BookingModal user={user} services={content.bookingServices} booking={content.booking} />
      <Toast />
    </>
  );
}
