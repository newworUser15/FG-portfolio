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

export const STUDIO_EMAIL = "florian.gitton21@gmail.com";
export const STUDIO_PHONE = "+33663755687";
export const STUDIO_PHONE_LABEL = "06 63 75 56 87";
export const STUDIO_INSTAGRAM = "https://instagram.com/Florian_wizi";
