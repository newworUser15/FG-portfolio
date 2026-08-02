import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { listAllAppointments } from "@/lib/data/appointments";
import { prettyDate } from "@/lib/format";
import { apptStatusMeta } from "@/lib/status";
import AdminAppointmentRow from "@/components/admin/AdminAppointmentRow";

export default async function AdminAppointmentsPage() {
  const user = await getSession();
  if (!user || user.role !== "admin") redirect("/login?next=/admin");

  const appointments = (await listAllAppointments()).map((a) => ({
    ...a,
    prettyDate: prettyDate(a.date),
    meta: apptStatusMeta(a.status),
  }));

  return (
    <main className="mx-auto w-full max-w-[880px] px-[clamp(16px,5vw,40px)]">
      <div className="pt-[30px]">
        <Link href="/admin" className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">← Admin</Link>
      </div>
      <header className="py-[18px_0_26px] pb-[26px] pt-[18px]">
        <h1 className="m-0 text-[clamp(1.9rem,6vw,3rem)] font-light tracking-[-0.02em]">Rendez-vous</h1>
      </header>

      {appointments.length > 0 ? (
        <div className="flex flex-col gap-2.5 pb-[72px]">
          {appointments.map((a) => <AdminAppointmentRow key={a.id} appointment={a} />)}
        </div>
      ) : (
        <p className="p-[8px_0_80px] text-[15px] text-muted">Aucun rendez-vous réservé pour le moment.</p>
      )}
    </main>
  );
}
