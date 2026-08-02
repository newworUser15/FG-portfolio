"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth/server";
import { setAppointmentStatus } from "../data/appointments";

export async function setAppointmentStatusAction(id: string, status: "confirmed" | "declined") {
  await requireAdmin();
  await setAppointmentStatus(id, status);
  revalidatePath("/admin/appointments");
  revalidatePath("/client/appointments");
}
