export function apptStatusMeta(status: string) {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    pending: { label: "En attente", color: "#9A7B12", bg: "#F6EFD6" },
    confirmed: { label: "Confirmé", color: "#3F7A52", bg: "#E3EFE5" },
    declined: { label: "Refusé", color: "#B0322B", bg: "#F4E3E1" },
  };
  return map[status] || { label: status, color: "#ADA79B", bg: "#EEE" };
}

export function quoteStatusMeta(status: string) {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    sent: { label: "Envoyé", color: "#9A7B12", bg: "#F6EFD6" },
    accepted: { label: "Accepté", color: "#3F7A52", bg: "#E3EFE5" },
    declined: { label: "Refusé", color: "#B0322B", bg: "#F4E3E1" },
  };
  return map[status] || { label: status, color: "#ADA79B", bg: "#EEE" };
}
