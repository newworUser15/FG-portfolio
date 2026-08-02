"use client";

import { useUi } from "./UiProvider";

export default function OpenBookingButton({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const { openBooking } = useUi();
  return (
    <button type="button" onClick={openBooking} className={className}>
      {children}
    </button>
  );
}
