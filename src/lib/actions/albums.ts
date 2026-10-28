"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth/server";
import {
  createAlbum, updateAlbum, deleteAlbum, addPhoto, deletePhoto, setCover, getAlbum,
  photosForAlbum, randomTone, randomAspect, reorderPhotos, updatePhotoCaption, type Visibility,
} from "../data/albums";
import { CATEGORIES } from "../constants";
import {
  checkImageFile, createSignedUploadUrl, deleteObjects, isGeneratedKey,
  keyFromPublicUrl, objectExists, publicUrlFor,
} from "../storage/supabase";

function revalidateAlbum(albumId: string) {
  revalidatePath(`/admin/album/${albumId}`);
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath(`/album/${albumId}`);
  revalidatePath("/client");
}

export async function createAlbumAction() {
  await requireAdmin();
  const dateLabel = new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const album = await createAlbum({
    title: "Album sans titre",
    dateLabel: dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1),
    category: "Portraits",
    visibility: "private",
  });
  revalidatePath("/admin");
  redirect(`/admin/album/${album.id}`);
}

export async function updateAlbumFieldAction(
  albumId: string,
  patch: { title?: string; dateLabel?: string; category?: string; visibility?: Visibility; clientEmail?: string }
) {
  await requireAdmin();
  const dbPatch: { title?: string; date_label?: string; category?: string; visibility?: Visibility; client_email?: string } = {};
  if (typeof patch.title === "string") {
    const title = patch.title.trim().slice(0, 150);
    if (title) dbPatch.title = title;
  }
  if (typeof patch.dateLabel === "string") {
    const dateLabel = patch.dateLabel.trim().slice(0, 60);
    if (dateLabel) dbPatch.date_label = dateLabel;
  }
  if (typeof patch.category === "string" && (CATEGORIES as readonly string[]).includes(patch.category)) {
    dbPatch.category = patch.category;
  }
  if (patch.visibility === "public" || patch.visibility === "private") {
    dbPatch.visibility = patch.visibility;
  }
  if (typeof patch.clientEmail === "string") {
    dbPatch.client_email = patch.clientEmail.trim().toLowerCase().slice(0, 200);
  }
  await updateAlbum(albumId, dbPatch);
  revalidateAlbum(albumId);
}

export async function deleteAlbumAction(albumId: string) {
  await requireAdmin();
  const photos = await photosForAlbum(albumId);
  await deleteAlbum(albumId);
  await deleteObjects(photos.map((p) => keyFromPublicUrl(p.src)).filter((k): k is string => !!k));
  revalidateAlbum(albumId);
  redirect("/admin");
}

export async function addPlaceholderPhotoAction(albumId: string) {
  await requireAdmin();
  const { w, h } = randomAspect();
  await addPhoto(albumId, { width: w, height: h, tone: randomTone(), caption: "Nouvelle image" });
  revalidateAlbum(albumId);
}

export async function deletePhotoAction(albumId: string, photoId: string) {
  await requireAdmin();
  const removed = await deletePhoto(photoId);
  const key = keyFromPublicUrl(removed?.src);
  if (key) await deleteObjects([key]);
  revalidateAlbum(albumId);
}

/** Nouvel ordre des photos : `orderedIds` doit contenir exactement les photos de l'album. */
export async function reorderPhotosAction(albumId: string, orderedIds: string[]): Promise<{ ok: boolean }> {
  await requireAdmin();
  const current = await photosForAlbum(albumId);
  const ids = Array.isArray(orderedIds) ? orderedIds.map(String) : [];
  const same =
    ids.length === current.length &&
    new Set(ids).size === ids.length &&
    current.every((p) => ids.includes(p.id));
  if (!same) return { ok: false };
  await reorderPhotos(albumId, ids);
  revalidateAlbum(albumId);
  return { ok: true };
}

export async function updatePhotoCaptionAction(albumId: string, photoId: string, caption: string) {
  await requireAdmin();
  await updatePhotoCaption(albumId, String(photoId), String(caption ?? "").trim().slice(0, 200));
  revalidateAlbum(albumId);
}

export async function setCoverAction(albumId: string, photoId: string) {
  await requireAdmin();
  await setCover(albumId, photoId);
  revalidateAlbum(albumId);
}

export type UploadTicket = { ok: true; key: string; uploadUrl: string } | { ok: false; error: string };

/** Étape 1 de l'envoi : vérifie le fichier et renvoie une URL d'envoi signée. */
export async function createPhotoUploadAction(
  albumId: string,
  file: { name: string; type: string; size: number }
): Promise<UploadTicket> {
  await requireAdmin();
  if (!(await getAlbum(albumId))) return { ok: false, error: "Album introuvable." };
  const check = checkImageFile(file);
  if ("error" in check) return { ok: false, error: check.error };
  // Nom de fichier aléatoire et impossible à deviner.
  const key = `albums/${albumId}/${randomUUID()}.${check.ext}`;
  const uploadUrl = await createSignedUploadUrl(key);
  return { ok: true, key, uploadUrl };
}

/** Étape 2 : une fois le fichier envoyé, on l'enregistre dans l'album. */
export async function registerUploadedPhotoAction(
  albumId: string,
  input: { key: string; caption: string; width: number; height: number }
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!isGeneratedKey(input.key, `albums/${albumId}/`)) {
    return { ok: false, error: "Fichier invalide." };
  }
  if (!(await objectExists(input.key))) return { ok: false, error: "Le fichier n'a pas été reçu." };
  const width = Number.isFinite(input.width) && input.width > 0 ? Math.round(input.width) : 4;
  const height = Number.isFinite(input.height) && input.height > 0 ? Math.round(input.height) : 5;
  await addPhoto(albumId, {
    src: publicUrlFor(input.key),
    width,
    height,
    tone: randomTone(),
    caption: String(input.caption || "").slice(0, 200),
  });
  revalidateAlbum(albumId);
  return { ok: true };
}
