import { query, queryOne, exec, uid } from "../db";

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

export async function listAllAppointments(): Promise<AppointmentRow[]> {
  return query<AppointmentRow>("SELECT * FROM appointments ORDER BY date ASC, slot ASC");
}

export async function listAppointmentsFor(email: string): Promise<AppointmentRow[]> {
  return query<AppointmentRow>(
    "SELECT * FROM appointments WHERE lower(client_email) = lower($1) ORDER BY date ASC, slot ASC",
    [email]
  );
}

export async function isSlotTaken(date: string, slot: string): Promise<boolean> {
  const row = await queryOne(
    "SELECT 1 FROM appointments WHERE date = $1 AND slot = $2 AND status != 'declined'",
    [date, slot]
  );
  return !!row;
}

export async function appointmentCountsByDate(): Promise<Map<string, number>> {
  const rows = await query<{ date: string; c: string }>(
    "SELECT date, COUNT(*) as c FROM appointments WHERE status != 'declined' GROUP BY date"
  );
  return new Map(rows.map((r) => [r.date, Number(r.c)]));
}

export async function createAppointment(input: {
  clientEmail: string;
  clientName: string;
  service: string;
  date: string;
  slot: string;
  note: string;
}): Promise<AppointmentRow> {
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
  await exec(
    `INSERT INTO appointments (id, client_email, client_name, service, date, slot, status, note, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [row.id, row.client_email, row.client_name, row.service, row.date, row.slot, row.status, row.note, row.created_at]
  );
  return row;
}

export async function setAppointmentStatus(id: string, status: AppointmentStatus): Promise<void> {
  await exec("UPDATE appointments SET status = $1 WHERE id = $2", [status, id]);
}
