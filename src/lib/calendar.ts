import { ymd } from "./format";
import { isClosedDate, type SiteContent } from "./site-content";

export const MONTH_NAMES = [
  "Janvier","Février","Mars","Avril","Mai","Juin",
  "Juillet","Août","Septembre","Octobre","Novembre","Décembre",
];
export const DOW_LABELS = ["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"];

export type CalCell =
  | { blank: true }
  | {
      blank: false;
      iso: string;
      day: number;
      disabled: boolean;
      isToday: boolean;
      hasAppointments: boolean;
    };

export function buildMonth(
  year: number,
  month: number,
  apptCounts: Record<string, number>,
  booking: SiteContent["booking"]
): CalCell[] {
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7; // Mon = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayIso = ymd(new Date());
  const cells: CalCell[] = [];
  for (let i = 0; i < firstDow; i++) cells.push({ blank: true });
  for (let d = 1; d <= daysInMonth; d++) {
    const iso =
      year + "-" + String(month + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
    const past = iso < todayIso;
    const closed = isClosedDate(iso, booking);
    cells.push({
      blank: false,
      iso,
      day: d,
      disabled: past || closed,
      isToday: iso === todayIso,
      hasAppointments: (apptCounts[iso] || 0) > 0,
    });
  }
  return cells;
}
