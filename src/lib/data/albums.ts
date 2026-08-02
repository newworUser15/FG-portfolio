import { db, uid } from "../db";

export type Visibility = "public" | "private";

export type AlbumRow = {
  id: string;
  title: string;
  date_label: string;
  category: string;
  visibility: Visibility;
  client_email: string;
  cover_photo_id: string | null;
  sort_order: number;
  created_at: number;
};

export type PhotoRow = {
  id: string;
  album_id: string;
  src: string | null;
  width: number;
  height: number;
  tone: string;
  caption: string;
  sort_order: number;
};

export function listAlbumsWithCounts(): (AlbumRow & { photo_count: number })[] {
  return db
    .prepare(
      `SELECT a.*, (SELECT COUNT(*) FROM photos p WHERE p.album_id = a.id) as photo_count
       FROM albums a ORDER BY a.sort_order DESC, a.created_at DESC`
    )
    .all() as (AlbumRow & { photo_count: number })[];
}

export function listAlbums(): AlbumRow[] {
  return db
    .prepare("SELECT * FROM albums ORDER BY sort_order DESC, created_at DESC")
    .all() as AlbumRow[];
}

export function listPublicAlbums(): AlbumRow[] {
  return db
    .prepare(
      "SELECT * FROM albums WHERE visibility = 'public' ORDER BY sort_order DESC, created_at DESC"
    )
    .all() as AlbumRow[];
}

export function listPrivateAlbumsFor(email: string): AlbumRow[] {
  return db
    .prepare(
      "SELECT * FROM albums WHERE visibility = 'private' AND lower(client_email) = lower(?) ORDER BY created_at DESC"
    )
    .all(email) as AlbumRow[];
}

export function getAlbum(id: string): AlbumRow | undefined {
  return db.prepare("SELECT * FROM albums WHERE id = ?").get(id) as
    | AlbumRow
    | undefined;
}

export function photosForAlbum(albumId: string): PhotoRow[] {
  return db
    .prepare("SELECT * FROM photos WHERE album_id = ? ORDER BY sort_order ASC")
    .all(albumId) as PhotoRow[];
}

export function coverPhoto(album: AlbumRow): PhotoRow | undefined {
  const photos = photosForAlbum(album.id);
  if (!photos.length) return undefined;
  if (album.cover_photo_id) {
    return photos.find((p) => p.id === album.cover_photo_id) ?? photos[0];
  }
  return photos[0];
}

export function createAlbum(input: {
  title: string;
  dateLabel: string;
  category: string;
  visibility: Visibility;
  clientEmail?: string;
}): AlbumRow {
  const row: AlbumRow = {
    id: uid("a"),
    title: input.title,
    date_label: input.dateLabel,
    category: input.category,
    visibility: input.visibility,
    client_email: input.clientEmail ?? "",
    cover_photo_id: null,
    sort_order: Date.now(),
    created_at: Date.now(),
  };
  db.prepare(
    `INSERT INTO albums (id, title, date_label, category, visibility, client_email, cover_photo_id, sort_order, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    row.id,
    row.title,
    row.date_label,
    row.category,
    row.visibility,
    row.client_email,
    row.cover_photo_id,
    row.sort_order,
    row.created_at
  );
  return row;
}

export function updateAlbum(
  id: string,
  patch: Partial<Pick<AlbumRow, "title" | "category" | "visibility" | "client_email">>
) {
  const fields = Object.keys(patch);
  if (!fields.length) return;
  const setClause = fields.map((f) => `${f} = ?`).join(", ");
  const values = fields.map((f) => (patch as Record<string, unknown>)[f]) as (string | number | null)[];
  db.prepare(`UPDATE albums SET ${setClause} WHERE id = ?`).run(...values, id);
}

export function deleteAlbum(id: string) {
  db.prepare("DELETE FROM albums WHERE id = ?").run(id);
}

export function setCover(albumId: string, photoId: string) {
  db.prepare("UPDATE albums SET cover_photo_id = ? WHERE id = ?").run(
    photoId,
    albumId
  );
}

export function addPhoto(
  albumId: string,
  input: { src?: string | null; width: number; height: number; tone: string; caption: string }
): PhotoRow {
  const count = db
    .prepare("SELECT COUNT(*) as c FROM photos WHERE album_id = ?")
    .get(albumId) as { c: number };
  const row: PhotoRow = {
    id: uid("p"),
    album_id: albumId,
    src: input.src ?? null,
    width: input.width,
    height: input.height,
    tone: input.tone,
    caption: input.caption,
    sort_order: count.c,
  };
  db.prepare(
    `INSERT INTO photos (id, album_id, src, width, height, tone, caption, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(row.id, row.album_id, row.src, row.width, row.height, row.tone, row.caption, row.sort_order);
  return row;
}

export function deletePhoto(photoId: string) {
  db.prepare("DELETE FROM photos WHERE id = ?").run(photoId);
}

export function randomTone(): string {
  const tones = [
    "#3A362F", "#2E3230", "#332B26", "#28312F", "#3B2E26", "#2A2E2C",
    "#362E29", "#2C302D", "#332F2A", "#26282A", "#352E27", "#2A2D28",
  ];
  return tones[Math.floor(Math.random() * tones.length)];
}

export function randomAspect(): { w: number; h: number } {
  const ar: [number, number][] = [[4, 5], [3, 4], [1, 1], [4, 3], [5, 4], [2, 3], [3, 2]];
  const [w, h] = ar[Math.floor(Math.random() * ar.length)];
  return { w, h };
}
