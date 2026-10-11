"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Lightbox from "@/components/Lightbox";
import type { AlbumRow } from "@/lib/data/albums";
import type { PhotoVM } from "@/lib/photo-view";
import {
  updateAlbumFieldAction, deleteAlbumAction, addPlaceholderPhotoAction,
  deletePhotoAction, setCoverAction, createPhotoUploadAction, registerUploadedPhotoAction,
} from "@/lib/actions/albums";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/constants";

const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] }));

/** Lit les dimensions réelles d'une image (pour respecter son format dans la grille). */
async function imageSize(file: File): Promise<{ width: number; height: number }> {
  try {
    const bmp = await createImageBitmap(file);
    const size = { width: bmp.width, height: bmp.height };
    bmp.close();
    return size;
  } catch {
    return { width: 4, height: 5 };
  }
}

/** Envoie les fichiers un par un directement vers Supabase Storage. */
async function uploadFiles(
  albumId: string,
  files: File[],
  onProgress: (msg: string) => void
): Promise<string[]> {
  const errors: string[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress(`Envoi ${i + 1}/${files.length} : ${file.name}`);
    try {
      const ticket = await createPhotoUploadAction(albumId, { name: file.name, type: file.type, size: file.size });
      if (!ticket.ok) { errors.push(ticket.error); continue; }
      const res = await fetch(ticket.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type, "x-upsert": "false" },
        body: file,
      });
      if (!res.ok) { errors.push(`« ${file.name} » : échec de l'envoi (${res.status}).`); continue; }
      const { width, height } = await imageSize(file);
      const saved = await registerUploadedPhotoAction(albumId, {
        key: ticket.key,
        caption: file.name.replace(/\.[^.]+$/, ""),
        width,
        height,
      });
      if (!saved.ok) errors.push(`« ${file.name} » : ${saved.error}`);
    } catch {
      errors.push(`« ${file.name} » : erreur réseau.`);
    }
  }
  return errors;
}

const pubActive = "px-4 py-[9px] border border-paper bg-paper text-ink text-[11px] tracking-[0.12em] uppercase cursor-pointer";
const pubIdle = "px-4 py-[9px] border border-border-2 bg-surface text-muted-2 text-[11px] tracking-[0.12em] uppercase cursor-pointer";

export default function AlbumManager({
  album,
  photos,
}: {
  album: AlbumRow;
  photos: (PhotoVM & { isCover: boolean })[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState(album.title);
  const [pending, startTransition] = useTransition();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);

  const commitTitle = () => {
    if (title !== album.title) {
      startTransition(async () => {
        await updateAlbumFieldAction(album.id, { title });
        router.refresh();
      });
    }
  };

  const setCategory = (category: string) => startTransition(async () => { await updateAlbumFieldAction(album.id, { category }); router.refresh(); });
  const setVisibility = (visibility: "public" | "private") => startTransition(async () => { await updateAlbumFieldAction(album.id, { visibility }); router.refresh(); });
  const setClientEmail = (clientEmail: string) => startTransition(async () => { await updateAlbumFieldAction(album.id, { clientEmail }); });

  const isPrivate = album.visibility === "private";

  return (
    <>
      <section className="mb-[26px] border-b border-border pb-6 pt-[18px]">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={commitTitle}
          className="w-full border-b border-transparent bg-transparent p-[2px_0] font-light outline-none"
          style={{ fontSize: "clamp(1.7rem,5vw,2.8rem)", letterSpacing: "-0.02em" }}
        />
        <div className="mt-5 flex flex-wrap items-center gap-[18px]">
          <div>
            <label className="mb-1.5 block text-[10px] tracking-[0.16em] uppercase text-muted">Catégorie</label>
            <select
              value={album.category}
              onChange={(e) => setCategory(e.target.value)}
              className="border border-border-2 bg-surface p-[9px_12px] text-[16px] outline-none"
            >
              {CATEGORY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] tracking-[0.16em] uppercase text-muted">Visibilité</label>
            <div className="flex">
              <button onClick={() => setVisibility("public")} className={!isPrivate ? pubActive : pubIdle}>Public</button>
              <button onClick={() => setVisibility("private")} className={isPrivate ? pubActive : pubIdle}>Privé</button>
            </div>
          </div>
          {isPrivate && (
            <div className="min-w-[200px] flex-1">
              <label className="mb-1.5 block text-[10px] tracking-[0.16em] uppercase text-muted">Partagé avec (e-mail du client)</label>
              <input
                type="email"
                defaultValue={album.client_email}
                onBlur={(e) => setClientEmail(e.target.value)}
                placeholder="client@email.com"
                className="fgs-input"
              />
            </div>
          )}
        </div>
        <div className="mt-[22px] flex flex-wrap gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 border border-paper px-4 py-[11px] text-[11px] tracking-[0.16em] uppercase hover:bg-paper hover:text-ink">
            {uploadStatus ? "Envoi en cours…" : "Importer des images"}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              multiple
              className="hidden"
              disabled={uploadStatus !== null}
              onChange={(e) => {
                if (!e.target.files?.length) return;
                const files = Array.from(e.target.files);
                setUploadErrors([]);
                startTransition(async () => {
                  const errors = await uploadFiles(album.id, files, setUploadStatus);
                  setUploadStatus(null);
                  setUploadErrors(errors);
                  router.refresh();
                  if (fileInputRef.current) fileInputRef.current.value = "";
                });
              }}
            />
          </label>
          <button
            onClick={() => startTransition(async () => { await addPlaceholderPhotoAction(album.id); router.refresh(); })}
            className="border border-border-2 bg-surface px-4 py-[11px] text-[11px] tracking-[0.16em] uppercase text-muted-2 hover:border-paper hover:text-paper"
          >
            + Emplacement vide
          </button>
          <button
            onClick={() => { if (confirm("Supprimer cet album ?")) startTransition(async () => { await deleteAlbumAction(album.id); }); }}
            className="ml-auto border px-4 py-[11px] text-[11px] tracking-[0.16em] uppercase hover:text-ink"
            style={{ borderColor: "#5A3A34", background: "#1A1815", color: "#B0322B" }}
          >
            Supprimer l&rsquo;album
          </button>
        </div>
        {uploadStatus && <p className="mt-3 text-[13px] text-muted-2">{uploadStatus}</p>}
        {uploadErrors.length > 0 && (
          <ul className="mt-3 text-[13px] text-danger">
            {uploadErrors.map((err, i) => <li key={i}>{err}</li>)}
          </ul>
        )}
      </section>

      {photos.length > 0 ? (
        <div style={{ columnWidth: "clamp(160px,44vw,260px)", columnGap: "clamp(8px,2vw,14px)", paddingBottom: 72 }}>
          {photos.map((p, idx) => (
            <div key={p.id} className="mb-[clamp(10px,2vw,14px)]" style={{ breakInside: "avoid" }}>
              <div
                onClick={() => setLightboxIndex(idx)}
                className="relative min-h-[120px] w-full cursor-zoom-in overflow-hidden bg-cover bg-center"
                style={{ aspectRatio: p.aspect, backgroundColor: p.bg, backgroundImage: p.bgImage }}
              >
                {p.isCover && (
                  <span className="absolute top-2 left-2 bg-rust px-2 py-1 text-[9px] tracking-[0.14em] uppercase text-surface-3">Couverture</span>
                )}
              </div>
              <div className="flex gap-3.5 pt-[7px] px-0.5">
                <button
                  onClick={() => startTransition(async () => { await setCoverAction(album.id, p.id); router.refresh(); })}
                  className="border-none bg-transparent p-0 text-[10px] tracking-[0.12em] uppercase text-muted hover:text-rust"
                >
                  Définir comme couverture
                </button>
                <button
                  onClick={() => { if (confirm("Supprimer cette photo ?")) startTransition(async () => { await deletePhotoAction(album.id, p.id); router.refresh(); }); }}
                  className="border-none bg-transparent p-0 text-[10px] tracking-[0.12em] uppercase text-muted hover:text-danger"
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="p-[8px_0_80px] text-[15px] text-muted">
          Aucune image pour le moment — importez des photos ou ajoutez un emplacement vide pour commencer.
        </p>
      )}

      {lightboxIndex !== null && (
        <Lightbox
          photos={photos}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onStep={(delta) => setLightboxIndex((i) => (i === null ? i : (i + delta + photos.length) % photos.length))}
        />
      )}
      {pending && <span className="sr-only">Enregistrement…</span>}
    </>
  );
}
