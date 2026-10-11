"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setAppointmentStatusAction } from "@/lib/actions/appointments";
import type { AppointmentRow } from "@/lib/data/appointments";

export default function AdminAppointmentRow({
  appointment,
}: {
  appointment: AppointmentRow & { prettyDate: string; meta: { label: string; color: string; bg: string } };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const a = appointment;

  const act = (status: "confirmed" | "declined") =>
    startTransition(async () => {
      const res = await setAppointmentStatusAction(a.id, status);
      setError(res.ok ? null : res.error ?? "Erreur.");
      router.refresh();
    });

  return (
    <div className="border border-border bg-surface p-[16px_18px]">
      <div className="flex items-start justify-between gap-3.5">
        <div className="flex-1">
          <div className="text-[16px]">{a.service}</div>
          <div className="mt-1 text-[13px] text-muted-2">{a.client_name}</div>
          <div className="mt-[3px] text-[13px] tracking-[0.03em] text-muted">{a.prettyDate} · {a.slot}</div>
          {a.note && <div className="mt-2 text-[13px] leading-[1.5] text-muted-2">&ldquo;{a.note}&rdquo;</div>}
        </div>
        <span className="whitespace-nowrap px-[9px] py-1 text-[10px] tracking-[0.12em] uppercase" style={{ color: a.meta.color, background: a.meta.bg }}>
          {a.meta.label}
        </span>
      </div>
      {a.status === "pending" && (
        <div className="mt-3.5 flex gap-2">
          <button disabled={pending} onClick={() => act("confirmed")} className="bg-paper px-4 py-[9px] text-[11px] tracking-[0.12em] uppercase text-ink hover:bg-success">
            Confirmer
          </button>
          <button disabled={pending} onClick={() => act("declined")} className="border px-4 py-[9px] text-[11px] tracking-[0.12em] uppercase hover:text-ink hover:bg-danger" style={{ borderColor: "#5A3A34", background: "#1A1815", color: "#B0322B" }}>
            Refuser
          </button>
        </div>
      )}
      {error && <div className="mt-2 text-[13px] text-danger">{error}</div>}
    </div>
  );
}
