"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth/server";
import {
  createAlbum, updateAlbum, deleteAlbum, addPhoto, deletePhoto, setCover,
  randomTone, randomAspect, type Visibility,
} from "../data/albums";
import { uid } from "../db";
import { uploadPublicFile } from "../storage/s3";

export async function createAlbumAction() {
  await requireAdmin();
  const album = await createAlbum({ title: "Album sans titre", dateLabel: "Juin 2026", category: "Portraits", visibility: "private" });
  revalidatePath("/admin");
  redirect(`/admin/album/${album.id}`);
}

export async function updateAlbumFieldAction(
  albumId: string,
  patch: { title?: string; category?: string; visibility?: Visibility; clientEmail?: string }
) {
  await requireAdmin();
  const dbPatch: Record<string, string> = {};
  if (patch.title !== undefined) dbPatch.title = patch.title;
  if (patch.category !== undefined) dbPatch.category = patch.category;
  if (patch.visibility !== undefined) dbPatch.visibility = patch.visibility;
  if (patch.clientEmail !== undefined) dbPatch.client_email = patch.clientEmail;
  await updateAlbum(albumId, dbPatch as never);
  revalidatePath(`/admin/album/${albumId}`);
  revalidatePath("/admin");
}

export async function deleteAlbumAction(albumId: string) {
  await requireAdmin();
  await deleteAlbum(albumId);
  revalidatePath("/admin");
  redirect("/admin");
}

export async function addPlaceholderPhotoAction(albumId: string) {
  await requireAdmin();
  const { w, h } = randomAspect();
  await addPhoto(albumId, { width: w, height: h, tone: randomTone(), caption: "Nouvelle image" });
  revalidatePath(`/admin/album/${albumId}`);
}

export async function deletePhotoAction(albumId: string, photoId: string) {
  await requireAdmin();
  await deletePhoto(photoId);
  revalidatePath(`/admin/album/${albumId}`);
}

export async function setCoverAction(albumId: string, photoId: string) {
  await requireAdmin();
  await setCover(albumId, photoId);
  revalidatePath(`/admin/album/${albumId}`);
}

export async function uploadPhotosAction(albumId: string, formData: FormData) {
  await requireAdmin();
  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  for (const file of files) {
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const key = `albums/${albumId}/${uid("img")}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await uploadPublicFile(key, buffer, file.type || "application/octet-stream");
    await addPhoto(albumId, {
      src: url,
      width: 4,
      height: 5,
      tone: randomTone(),
      caption: file.name.replace(/\.[^.]+$/, ""),
    });
  }
  revalidatePath(`/admin/album/${albumId}`);
}
