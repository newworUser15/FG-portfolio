"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Lightbox from "@/components/Lightbox";
import type { AlbumRow } from "@/lib/data/albums";
import type { PhotoVM } from "@/lib/photo-view";
import {
  updateAlbumFieldAction, deleteAlbumAction, addPlaceholderPhotoAction,
  deletePhotoAction, setCoverAction, createPhotoUploadAction, registerUploadedPhotoAction,
  reorderPhotosAction, updatePhotoCaptionAction,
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

type AdminPhoto = PhotoVM & { isCover: boolean };

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

const tinyBtn =
  "border border-border-2 bg-surface px-2 py-[5px] text-[11px] leading-none text-muted-2 hover:border-paper hover:text-paper disabled:opacity-30";

const pubActive = "px-4 py-[9px] border border-paper bg-paper text-ink text-[11px] tracking-[0.12em] uppercase cursor-pointer";
const pubIdle = "px-4 py-[9px] border border-border-2 bg-surface text-muted-2 text-[11px] tracking-[0.12em] uppercase cursor-pointer";

export default function AlbumManager({
  album,
  photos,
}: {
  album: AlbumRow;
  photos: AdminPhoto[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState(album.title);
  const [dateLabel, setDateLabel] = useState(album.date_label);
  // Ordre local (mis à jour tout de suite, puis enregistré en base).
  const [order, setOrder] = useState<AdminPhoto[]>(photos);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [orderError, setOrderError] = useState(false);

  useEffect(() => setOrder(photos), [photos]); // eslint-disable-line react-hooks/set-state-in-effect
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

  const commitDateLabel = () => {
    const v = dateLabel.trim();
    if (!v) { setDateLabel(album.date_label); return; }
    if (v !== album.date_label) {
      startTransition(async () => { await updateAlbumFieldAction(album.id, { dateLabel: v }); router.refresh(); });
    }
  };

  const applyOrder = (next: AdminPhoto[]) => {
    const previous = order;
    if (next === previous) return;
    setOrder(next);
    setOrderError(false);
    startTransition(async () => {
      const res = await reorderPhotosAction(album.id, next.map((p) => p.id));
      if (!res.ok) { setOrder(previous); setOrderError(true); }
      router.refresh();
    });
  };

  const saveCaption = (photoId: string, value: string, original: string) => {
    if (value.trim() === original) return;
    startTransition(async () => { await updatePhotoCaptionAction(album.id, photoId, value); router.refresh(); });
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
            <label className="mb-1.5 block text-[10px] tracking-[0.16em] uppercase text-muted">Date affichée</label>
            <input
              type="text"
              value={dateLabel}
              maxLength={60}
              onChange={(e) => setDateLabel(e.target.value)}
              onBlur={commitDateLabel}
              onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
              placeholder="Juin 2026"
              className="w-[150px] border border-border-2 bg-surface p-[9px_12px] text-[16px] outline-none"
            />
          </div>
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

      {order.length > 0 ? (
        <>
          <p className="mb-3 text-[12px] text-muted">
            Glissez-déposez les photos pour changer leur ordre (ou utilisez les flèches ◀ ▶ sur téléphone).
            Cliquez sur une légende pour la modifier.
          </p>
          {orderError && (
            <p className="mb-3 text-[13px] text-danger">L&rsquo;ordre n&rsquo;a pas pu être enregistré. Rechargez la page et réessayez.</p>
          )}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(170px,44vw),1fr))] gap-[clamp(10px,2vw,14px)] pb-[72px]">
            {order.map((p, idx) => (
              <div
                key={p.id}
                draggable
                onDragStart={(e) => { setDragIndex(idx); e.dataTransfer.effectAllowed = "move"; }}
                onDragOver={(e) => { e.preventDefault(); if (overIndex !== idx) setOverIndex(idx); }}
                onDragLeave={() => setOverIndex((o) => (o === idx ? null : o))}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null) applyOrder(moveItem(order, dragIndex, idx));
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                onDragEnd={() => { setDragIndex(null); setOverIndex(null); }}
                className="flex flex-col"
                style={{
                  opacity: dragIndex === idx ? 0.4 : 1,
                  outline: overIndex === idx && dragIndex !== idx ? "2px solid #B05E3B" : "none",
                  outlineOffset: 2,
                }}
              >
                <div
                  onClick={() => setLightboxIndex(idx)}
                  className="relative aspect-[4/5] w-full cursor-grab overflow-hidden bg-cover bg-center active:cursor-grabbing"
                  style={{ backgroundColor: p.bg, backgroundImage: p.bgImage }}
                >
                  <span className="absolute top-2 right-2 bg-ink/80 px-1.5 py-[2px] text-[10px] text-muted-2">{idx + 1}</span>
                  {p.isCover && (
                    <span className="absolute top-2 left-2 bg-rust px-2 py-1 text-[9px] tracking-[0.14em] uppercase text-surface-3">Couverture</span>
                  )}
                </div>
                <input
                  type="text"
                  defaultValue={p.caption}
                  key={`${p.id}-${p.caption}`}
                  maxLength={200}
                  placeholder="Légende"
                  aria-label="Légende de la photo"
                  onBlur={(e) => saveCaption(p.id, e.target.value, p.caption)}
                  onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                  className="mt-[6px] w-full border border-transparent bg-transparent px-1 py-[3px] text-[13px] text-muted-2 outline-none hover:border-border-2 focus:border-border-2 focus:bg-surface"
                />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-0.5 pt-[5px]">
                  <div className="flex gap-1">
                    <button type="button" aria-label="Déplacer avant" disabled={idx === 0} onClick={() => applyOrder(moveItem(order, idx, idx - 1))} className={tinyBtn}>◀</button>
                    <button type="button" aria-label="Déplacer après" disabled={idx === order.length - 1} onClick={() => applyOrder(moveItem(order, idx, idx + 1))} className={tinyBtn}>▶</button>
                  </div>
                  {!p.isCover && (
                    <button
                      onClick={() => startTransition(async () => { await setCoverAction(album.id, p.id); router.refresh(); })}
                      className="border-none bg-transparent p-0 text-[10px] tracking-[0.12em] uppercase text-muted hover:text-rust"
                    >
                      Couverture
                    </button>
                  )}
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
        </>
      ) : (
        <p className="p-[8px_0_80px] text-[15px] text-muted">
          Aucune image pour le moment — importez des photos ou ajoutez un emplacement vide pour commencer.
        </p>
      )}

      {lightboxIndex !== null && (
        <Lightbox
          photos={order}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onStep={(delta) => setLightboxIndex((i) => (i === null ? i : (i + delta + order.length) % order.length))}
        />
      )}
      {pending && <span className="sr-only">Enregistrement…</span>}
    </>
  );
}
