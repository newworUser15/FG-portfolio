// Contenu modifiable du site (textes, tarifs, coordonnées, images fixes).
// Ce fichier est partagé entre le serveur et le navigateur : il ne doit
// rien importer de serveur.

export type ServiceItem = { title: string; detail: string };

export type SiteContent = {
  images: {
    /** Case « À propos » de l'accueil */
    aboutTile: string;
    /** Photo dans la fenêtre « À propos » */
    aboutModal: string;
    /** Case « Services » de l'accueil */
    servicesTile: string;
    /** Case « Contact » de l'accueil */
    contactTile: string;
  };
  /** Texte « À propos » ; une ligne vide sépare deux paragraphes. */
  aboutText: string;
  /** Tarifs affichés dans la fenêtre « Services ». */
  services: ServiceItem[];
  /** Types de séance proposés dans le formulaire de réservation. */
  bookingServices: string[];
  /** Réglages des rendez-vous. */
  booking: {
    /** Horaires proposés, "HH:MM", triés. */
    slots: string[];
    /** Jours de fermeture chaque semaine (0 = dimanche … 6 = samedi). */
    closedWeekdays: number[];
    /** Dates fermées ponctuellement (vacances…), "AAAA-MM-JJ". */
    closedDates: string[];
  };
  contact: {
    intro: string;
    email: string;
    phone: string;
    instagramUrl: string;
    instagramLabel: string;
    facebookUrl: string;
    facebookLabel: string;
  };
};

export type SiteImageSlot = keyof SiteContent["images"];

export const SITE_IMAGE_SLOTS: { slot: SiteImageSlot; label: string; hint: string }[] = [
  { slot: "aboutTile", label: "Case « À propos »", hint: "Grande image à gauche de l'accueil (format portrait)" },
  { slot: "aboutModal", label: "Photo de la fenêtre « À propos »", hint: "Affichée au-dessus du texte (format paysage)" },
  { slot: "servicesTile", label: "Case « Services »", hint: "Accueil, colonne de droite en haut" },
  { slot: "contactTile", label: "Case « Contact »", hint: "Accueil, colonne de droite en bas" },
];

export const DEFAULT_SITE_CONTENT: SiteContent = {
  images: {
    aboutTile: "https://picsum.photos/seed/fgsabout84/700/900",
    aboutModal: "https://picsum.photos/seed/fgs452/900/560",
    servicesTile: "https://picsum.photos/seed/fgs210/700/900",
    contactTile: "https://picsum.photos/seed/fgs311/700/900",
  },
  aboutText:
    "Je fais des photographies prises sans précipitation — celles vers lesquelles on revient. Basé entre la côte et la ville, je travaille en argentique et en numérique, et ce qui compte le plus pour moi, ce sont les petits moments vrais qui se glissent entre les instants prévus.\n\n" +
    "Mon travail a été publié dans la presse indépendante et figure dans des collections privées. Disponible pour des commandes, de l’éditorial et des mariages partout dans le monde.",
  services: [
    { title: "Séance portrait", detail: "2 heures · à partir de 420 €" },
    { title: "Reportage mariage", detail: "Journée complète · à partir de 2 400 €" },
    { title: "Éditorial / commercial", detail: "Demi-journée ou journée complète · sur devis" },
  ],
  bookingServices: [
    "Séance portrait",
    "Séance fiançailles",
    "Consultation mariage",
    "Revue d’album",
    "Shooting commercial",
  ],
  booking: {
    slots: ["09:00", "10:00", "11:00", "12:00", "13:30", "14:30", "15:30", "16:30"],
    closedWeekdays: [0],
    closedDates: [],
  },
  contact: {
    intro: "Pour les commandes, réservations et demandes de tirages —",
    email: "florian.gitton21@gmail.com",
    phone: "06 63 75 56 87",
    instagramUrl: "https://instagram.com/Florian_wizi",
    instagramLabel: "Instagram · @Florian_wizi",
    facebookUrl: "",
    facebookLabel: "Facebook · Autour d'un cliché",
  },
};

// --- Nettoyage / validation (utilisé à l'enregistrement ET à la lecture) ---

const str = (v: unknown, max: number, fallback = ""): string =>
  typeof v === "string" ? v.trim().slice(0, max) : fallback;

/** Accepte seulement http(s) ; sinon chaîne vide. */
export function safeUrl(v: unknown, max = 500): string {
  const s = str(v, max);
  if (!s) return "";
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch {
    return "";
  }
}

/** Lien tel: à partir d'un numéro affiché (« 06 63 75 56 87 » → « +33663755687 »). */
export function telHref(phone: string): string {
  let digits = phone.replace(/[^\d+]/g, "");
  if (/^0\d{9}$/.test(digits)) digits = "+33" + digits.slice(1);
  return digits;
}

/** Complète et nettoie un contenu partiel (données en base, formulaire admin). */
export function normalizeSiteContent(input: unknown): SiteContent {
  const d = DEFAULT_SITE_CONTENT;
  const raw = (input && typeof input === "object" ? input : {}) as Partial<Record<keyof SiteContent, unknown>>;
  const images = (raw.images && typeof raw.images === "object" ? raw.images : {}) as Record<string, unknown>;
  const contact = (raw.contact && typeof raw.contact === "object" ? raw.contact : {}) as Record<string, unknown>;

  const services = Array.isArray(raw.services)
    ? raw.services
        .map((s) => ({ title: str((s as ServiceItem)?.title, 120), detail: str((s as ServiceItem)?.detail, 240) }))
        .filter((s) => s.title)
        .slice(0, 12)
    : d.services;

  const bookingServices = Array.isArray(raw.bookingServices)
    ? Array.from(new Set(raw.bookingServices.map((s) => str(s, 80)).filter(Boolean))).slice(0, 12)
    : d.bookingServices;

  const email = str(contact.email, 200, d.contact.email);

  const booking = (raw.booking && typeof raw.booking === "object" ? raw.booking : {}) as Record<string, unknown>;
  const slots = Array.isArray(booking.slots)
    ? Array.from(new Set(booking.slots.map((s) => normalizeTime(s)).filter((s): s is string => !!s))).sort().slice(0, 24)
    : d.booking.slots;
  const closedWeekdays = Array.isArray(booking.closedWeekdays)
    ? Array.from(new Set(booking.closedWeekdays.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))).sort()
    : d.booking.closedWeekdays;
  const closedDates = Array.isArray(booking.closedDates)
    ? Array.from(new Set(booking.closedDates.map((s) => str(s, 10)).filter(isValidIsoDate))).sort().slice(0, 366)
    : d.booking.closedDates;

  return {
    images: {
      aboutTile: safeUrl(images.aboutTile) || d.images.aboutTile,
      aboutModal: safeUrl(images.aboutModal) || d.images.aboutModal,
      servicesTile: safeUrl(images.servicesTile) || d.images.servicesTile,
      contactTile: safeUrl(images.contactTile) || d.images.contactTile,
    },
    aboutText: typeof raw.aboutText === "string" ? str(raw.aboutText, 4000) : d.aboutText,
    services,
    bookingServices: bookingServices.length ? bookingServices : d.bookingServices,
    booking: {
      // Au moins un horaire et au moins un jour ouvert, sinon réglages par défaut.
      slots: slots.length ? slots : d.booking.slots,
      closedWeekdays: closedWeekdays.length < 7 ? closedWeekdays : d.booking.closedWeekdays,
      closedDates,
    },
    contact: {
      intro: typeof contact.intro === "string" ? str(contact.intro, 300) : d.contact.intro,
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : d.contact.email,
      phone: typeof contact.phone === "string" ? str(contact.phone, 40) : d.contact.phone,
      instagramUrl: "instagramUrl" in contact ? safeUrl(contact.instagramUrl) : d.contact.instagramUrl,
      instagramLabel: typeof contact.instagramLabel === "string" ? str(contact.instagramLabel, 80) : d.contact.instagramLabel,
      facebookUrl: "facebookUrl" in contact ? safeUrl(contact.facebookUrl) : d.contact.facebookUrl,
      facebookLabel: typeof contact.facebookLabel === "string" ? str(contact.facebookLabel, 80) : d.contact.facebookLabel,
    },
  };
}

/** "9:00", "09h30", "9h" → "09:00" / "09:30" ; null si invalide. */
export function normalizeTime(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const m = v.trim().match(/^(\d{1,2})\s*(?:[:hH]\s*(\d{2})?)?$/);
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2] ?? 0);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/** Vrai pour une vraie date "AAAA-MM-JJ". */
export function isValidIsoDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Jour de la semaine (0 = dimanche) d'une date "AAAA-MM-JJ", sans souci de fuseau. */
export function weekdayOf(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** La date est-elle fermée (jour de fermeture hebdomadaire ou date bloquée) ? */
export function isClosedDate(iso: string, booking: SiteContent["booking"]): boolean {
  return booking.closedWeekdays.includes(weekdayOf(iso)) || booking.closedDates.includes(iso);
}

export const WEEKDAY_LABELS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

/** Découpe le texte « À propos » en paragraphes. */
export function paragraphs(text: string): string[] {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}
