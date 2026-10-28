"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth/server";
import { getSiteContent, saveSiteContent } from "../data/site-content";
import {
  DEFAULT_SITE_CONTENT, SITE_IMAGE_SLOTS, normalizeSiteContent,
  type SiteContent, type SiteImageSlot,
} from "../site-content";
import {
  checkImageFile, createSignedUploadUrl, deleteObjects, isGeneratedKey,
  keyFromPublicUrl, objectExists, publicUrlFor,
} from "../storage/supabase";

const SITE_PREFIX = "site/";

function isSlot(v: unknown): v is SiteImageSlot {
  return SITE_IMAGE_SLOTS.some((s) => s.slot === v);
}

function revalidateSite() {
  // Le contenu apparaît dans le layout (fenêtres, réservation) : tout revalider.
  revalidatePath("/", "layout");
}

/** Supprime l'ancienne image si elle venait de notre stockage. */
async function removeIfOurs(url: string, stillUsed: string[]) {
  if (stillUsed.includes(url)) return;
  const key = keyFromPublicUrl(url);
  if (key && key.startsWith(SITE_PREFIX)) await deleteObjects([key]);
}

/** Enregistre les textes, tarifs, coordonnées et prestations (pas les images). */
export async function saveSiteTextsAction(
  input: Omit<SiteContent, "images">
): Promise<{ ok: boolean; error?: string; content?: SiteContent }> {
  await requireAdmin();
  const current = await getSiteContent();
  const next = normalizeSiteContent({ ...input, images: current.images });
  if (!next.bookingServices.length) return { ok: false, error: "Gardez au moins un type de séance." };
  await saveSiteContent(next);
  revalidateSite();
  return { ok: true, content: next };
}

export type SiteUploadTicket = { ok: true; key: string; uploadUrl: string } | { ok: false; error: string };

/** Étape 1 : prépare l'envoi d'une image fixe du site. */
export async function createSiteImageUploadAction(
  slot: SiteImageSlot,
  file: { name: string; type: string; size: number }
): Promise<SiteUploadTicket> {
  await requireAdmin();
  if (!isSlot(slot)) return { ok: false, error: "Emplacement inconnu." };
  const check = checkImageFile(file);
  if ("error" in check) return { ok: false, error: check.error };
  const key = `${SITE_PREFIX}${randomUUID()}.${check.ext}`;
  return { ok: true, key, uploadUrl: await createSignedUploadUrl(key) };
}

/** Étape 2 : l'image est envoyée, on la met en place. */
export async function setSiteImageAction(
  slot: SiteImageSlot,
  key: string
): Promise<{ ok: boolean; error?: string; url?: string }> {
  await requireAdmin();
  if (!isSlot(slot) || !isGeneratedKey(key, SITE_PREFIX)) return { ok: false, error: "Fichier invalide." };
  if (!(await objectExists(key))) return { ok: false, error: "Le fichier n'a pas été reçu." };
  const current = await getSiteContent();
  const previous = current.images[slot];
  const url = publicUrlFor(key);
  const next: SiteContent = { ...current, images: { ...current.images, [slot]: url } };
  await saveSiteContent(next);
  await removeIfOurs(previous, Object.values(next.images));
  revalidateSite();
  return { ok: true, url };
}

/** Remet l'image d'exemple d'origine. */
export async function resetSiteImageAction(slot: SiteImageSlot): Promise<{ ok: boolean; url?: string }> {
  await requireAdmin();
  if (!isSlot(slot)) return { ok: false };
  const current = await getSiteContent();
  const previous = current.images[slot];
  const url = DEFAULT_SITE_CONTENT.images[slot];
  const next: SiteContent = { ...current, images: { ...current.images, [slot]: url } };
  await saveSiteContent(next);
  await removeIfOurs(previous, Object.values(next.images));
  revalidateSite();
  return { ok: true, url };
}
