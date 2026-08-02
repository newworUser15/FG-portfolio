import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { listAppointmentsFor } from "@/lib/data/appointments";
import { prettyDate } from "@/lib/format";
import { apptStatusMeta } from "@/lib/status";
import OpenBookingButton from "@/components/ui/OpenBookingButton";

export default async function ClientAppointmentsPage() {
  const user = await getSession();
  if (!user) redirect("/login?next=/client/appointments");

  const appointments = await listAppointmentsFor(user.email);

  return (
    <main className="mx-auto w-full max-w-[760px] px-[clamp(16px,5vw,40px)]">
      <div className="pt-[30px]">
        <Link href="/client" className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">← Espace client</Link>
      </div>
      <header className="flex flex-wrap items-end justify-between gap-3.5 py-[18px_0_26px] pb-[26px] pt-[18px]">
        <h1 className="m-0 text-[clamp(1.9rem,6vw,3rem)] font-light tracking-[-0.02em]">Rendez-vous</h1>
        <OpenBookingButton className="bg-paper px-[18px] py-3 text-[11px] tracking-[0.16em] uppercase text-ink hover:bg-rust">
          + Réserver
        </OpenBookingButton>
      </header>

      {appointments.length > 0 ? (
        <div className="flex flex-col gap-2.5 pb-16">
          {appointments.map((a) => {
            const meta = apptStatusMeta(a.status);
            return (
              <div key={a.id} className="flex items-start justify-between gap-3.5 border border-border bg-surface p-[16px_18px]">
                <div className="flex-1">
                  <div className="text-[16px]">{a.service}</div>
                  <div className="mt-1 text-[13px] tracking-[0.03em] text-muted">{prettyDate(a.date)} · {a.slot}</div>
                  {a.note && <div className="mt-2 text-[13px] leading-[1.5] text-muted-2">&ldquo;{a.note}&rdquo;</div>}
                </div>
                <span className="whitespace-nowrap px-[9px] py-1 text-[10px] tracking-[0.12em] uppercase" style={{ color: meta.color, background: meta.bg }}>
                  {meta.label}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="p-[8px_0_80px] text-[15px] text-muted">
          Aucun rendez-vous pour le moment.{" "}
          <OpenBookingButton className="border-b border-rust text-rust">Réservez une séance</OpenBookingButton>.
        </p>
      )}
    </main>
  );
}
