"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "../auth/server";
import {
  appointmentCountsByDate,
  createAppointment,
  isSlotTaken,
} from "../data/appointments";
import { SLOTS } from "../constants";
import { getSiteContent } from "../data/site-content";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS_AHEAD = 365;

/** Date du jour à Paris (le serveur Vercel tourne en UTC). */
function todayInParis(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

/** Vérifie qu'une date "AAAA-MM-JJ" est réservable : réelle, pas passée, pas un dimanche, < 1 an. */
function bookableDateError(date: string): string | null {
  if (!DATE_RE.test(date)) return "Date invalide.";
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return "Date invalide.";
  if (date < todayInParis()) return "Cette date est déjà passée.";
  if (dt.getUTCDay() === 0) return "Le studio est fermé le dimanche.";
  const max = new Date(Date.now() + MAX_DAYS_AHEAD * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (date > max) return "Les réservations sont ouvertes sur un an maximum.";
  return null;
}

export async function getMonthAvailabilityAction(): Promise<Record<string, number>> {
  const map = await appointmentCountsByDate();
  return Object.fromEntries(map);
}

export async function getSlotsForDateAction(
  date: string
): Promise<{ slot: string; taken: boolean }[]> {
  if (!DATE_RE.test(String(date))) return [];
  return Promise.all(SLOTS.map(async (slot) => ({ slot, taken: await isSlotTaken(date, slot) })));
}

export type BookingState = { error?: string; success?: string } | null;

export async function createBookingAction(
  _prev: BookingState,
  formData: FormData
): Promise<BookingState> {
  const user = await requireUser().catch(() => null);
  if (!user) {
    redirect("/login?next=/client");
  }

  const date = String(formData.get("date") || "");
  const slot = String(formData.get("slot") || "");
  const service = String(formData.get("service") || "");
  const note = String(formData.get("note") || "").trim().slice(0, 1000);

  if (!date || !slot) {
    return { error: "Choisissez d’abord une date et une heure." };
  }
  const dateError = bookableDateError(date);
  if (dateError) return { error: dateError };
  if (!(SLOTS as readonly string[]).includes(slot)) {
    return { error: "Créneau invalide." };
  }
  if (!(await getSiteContent()).bookingServices.includes(service)) {
    return { error: "Prestation invalide." };
  }
  if (await isSlotTaken(date, slot)) {
    return { error: "Ce créneau vient d’être réservé. Choisissez-en un autre." };
  }

  try {
    await createAppointment({
      clientEmail: user.email,
      clientName: user.name,
      service,
      date,
      slot,
      note,
    });
  } catch (err) {
    // 23505 = violation de l'index unique : quelqu'un a réservé ce créneau
    // au même instant.
    if ((err as { code?: string })?.code === "23505") {
      return { error: "Ce créneau vient d’être réservé. Choisissez-en un autre." };
    }
    throw err;
  }

  revalidatePath("/client/appointments");
  revalidatePath("/admin/appointments");
  revalidatePath("/admin");
  return { success: `Demande envoyée pour le ${date} à ${slot}` };
}
