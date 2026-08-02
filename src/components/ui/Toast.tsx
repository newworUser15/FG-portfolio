"use client";

import { useUi } from "./UiProvider";

export default function Toast() {
  const { toast } = useUi();
  if (!toast) return null;
  return (
    <div
      className="fixed left-1/2 bottom-[26px] z-[120] -translate-x-1/2 bg-paper px-[22px] py-[13px] text-[13px] tracking-[0.04em] text-ink shadow-[0_10px_34px_rgba(0,0,0,0.28)]"
    >
      {toast}
    </div>
  );
}
