"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth/server";
import { setAppointmentStatus } from "../data/appointments";

export async function setAppointmentStatusAction(
  id: string,
  status: "confirmed" | "declined"
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (status !== "confirmed" && status !== "declined") return { ok: false, error: "Statut invalide." };
  try {
    await setAppointmentStatus(String(id), status);
  } catch (err) {
    if ((err as { code?: string })?.code === "23505") {
      return { ok: false, error: "Ce créneau est déjà pris par un autre rendez-vous." };
    }
    throw err;
  }
  revalidatePath("/admin/appointments");
  revalidatePath("/client/appointments");
  revalidatePath("/admin");
  return { ok: true };
}
