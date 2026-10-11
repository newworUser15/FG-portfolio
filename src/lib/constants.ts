export const SERVICES = [
  "Séance portrait",
  "Séance fiançailles",
  "Consultation mariage",
  "Revue d’album",
  "Shooting commercial",
] as const;

export const SLOTS = [
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:30",
  "14:30",
  "15:30",
  "16:30",
] as const;

export const CATEGORIES = ["Portraits", "Weddings", "Landscapes", "Street"] as const;
export type Category = (typeof CATEGORIES)[number];

// Libellés affichés partout sur le site (accueil, admin, espace client).
// Les clés internes restent en anglais pour ne pas toucher aux données.
export const CATEGORY_LABELS: Record<Category, string> = {
  Portraits: "Portraits",
  Landscapes: "Mode",
  Weddings: "Mariage",
  Street: "Documentaire",
};

export const STUDIO_EMAIL = "florian.gitton21@gmail.com";
export const STUDIO_PHONE = "+33663755687";
export const STUDIO_PHONE_LABEL = "06 63 75 56 87";
export const STUDIO_INSTAGRAM = "https://instagram.com/Florian_wizi";
