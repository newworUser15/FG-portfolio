"use server";

import { redirect } from "next/navigation";
import { requireUser } from "../auth/server";
import {
  appointmentCountsByDate,
  createAppointment,
  isSlotTaken,
} from "../data/appointments";
import { SLOTS } from "../constants";

export async function getMonthAvailabilityAction(): Promise<Record<string, number>> {
  const map = appointmentCountsByDate();
  return Object.fromEntries(map);
}

export async function getSlotsForDateAction(
  date: string
): Promise<{ slot: string; taken: boolean }[]> {
  return SLOTS.map((slot) => ({ slot, taken: isSlotTaken(date, slot) }));
}

export type BookingState = { error?: string; success?: string } | null;

export async function createBookingAction(
  _prev: BookingState,
  formData: FormData
): Promise<BookingState> {
  const user = await requireUser().catch(() => null);
  if (!user) {
    redirect("/login?next=/");
  }

  const date = String(formData.get("date") || "");
  const slot = String(formData.get("slot") || "");
  const service = String(formData.get("service") || "");
  const note = String(formData.get("note") || "");

  if (!date || !slot) {
    return { error: "Choisissez d’abord une date et une heure." };
  }
  if (isSlotTaken(date, slot)) {
    return { error: "Ce créneau vient d’être réservé. Choisissez-en un autre." };
  }

  createAppointment({
    clientEmail: user.email,
    clientName: user.name,
    service,
    date,
    slot,
    note,
  });

  return { success: `Demande envoyée pour le ${date} à ${slot}` };
}
