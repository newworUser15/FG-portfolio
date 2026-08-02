export function money(n: number): string {
  return (
    Number(n || 0).toLocaleString("fr-FR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }) + " $"
  );
}

export function prettyDate(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("fr-FR", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function ymd(d: Date): string {
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}

export function fmtTime(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? d.toLocaleTimeString("fr-FR", { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString("fr-FR", { month: "short", day: "numeric" });
}

export function catFR(cat: string): string {
  const map: Record<string, string> = {
    Portraits: "Portraits",
    Weddings: "Mariages",
    Landscapes: "Paysages",
    Street: "Rue",
    All: "Tout",
  };
  return map[cat] || cat;
}
