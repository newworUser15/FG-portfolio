import { db, uid } from "../db";

export type AppointmentStatus = "pending" | "confirmed" | "declined";

export type AppointmentRow = {
  id: string;
  client_email: string;
  client_name: string;
  service: string;
  date: string;
  slot: string;
  status: AppointmentStatus;
  note: string;
  created_at: number;
};

export function listAllAppointments(): AppointmentRow[] {
  return db
    .prepare("SELECT * FROM appointments ORDER BY date ASC, slot ASC")
    .all() as AppointmentRow[];
}

export function listAppointmentsFor(email: string): AppointmentRow[] {
  return db
    .prepare(
      "SELECT * FROM appointments WHERE lower(client_email) = lower(?) ORDER BY date ASC, slot ASC"
    )
    .all(email) as AppointmentRow[];
}

export function isSlotTaken(date: string, slot: string): boolean {
  const row = db
    .prepare(
      "SELECT 1 FROM appointments WHERE date = ? AND slot = ? AND status != 'declined'"
    )
    .get(date, slot);
  return !!row;
}

export function appointmentCountsByDate(): Map<string, number> {
  const rows = db
    .prepare(
      "SELECT date, COUNT(*) as c FROM appointments WHERE status != 'declined' GROUP BY date"
    )
    .all() as { date: string; c: number }[];
  return new Map(rows.map((r) => [r.date, r.c]));
}

export function createAppointment(input: {
  clientEmail: string;
  clientName: string;
  service: string;
  date: string;
  slot: string;
  note: string;
}): AppointmentRow {
  const row: AppointmentRow = {
    id: uid("apt"),
    client_email: input.clientEmail,
    client_name: input.clientName,
    service: input.service,
    date: input.date,
    slot: input.slot,
    status: "pending",
    note: input.note,
    created_at: Date.now(),
  };
  db.prepare(
    `INSERT INTO appointments (id, client_email, client_name, service, date, slot, status, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    row.id, row.client_email, row.client_name, row.service, row.date,
    row.slot, row.status, row.note, row.created_at
  );
  return row;
}

export function setAppointmentStatus(id: string, status: AppointmentStatus) {
  db.prepare("UPDATE appointments SET status = ? WHERE id = ?").run(status, id);
}
