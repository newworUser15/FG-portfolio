import { query, queryOne, exec, uid } from "../db";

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

export async function listAlbums(): Promise<AlbumRow[]> {
  return query<AlbumRow>("SELECT * FROM albums ORDER BY sort_order DESC, created_at DESC");
}

export async function listAlbumsWithCounts(): Promise<(AlbumRow & { photo_count: number })[]> {
  const rows = await query<AlbumRow & { photo_count: string }>(
    `SELECT a.*, COUNT(p.id) as photo_count
     FROM albums a
     LEFT JOIN photos p ON p.album_id = a.id
     GROUP BY a.id
     ORDER BY a.sort_order DESC, a.created_at DESC`
  );
  return rows.map((r) => ({ ...r, photo_count: Number(r.photo_count) }));
}

export async function listPublicAlbums(): Promise<AlbumRow[]> {
  return query<AlbumRow>(
    "SELECT * FROM albums WHERE visibility = 'public' ORDER BY sort_order DESC, created_at DESC"
  );
}

export async function listPrivateAlbumsFor(email: string): Promise<AlbumRow[]> {
  return query<AlbumRow>(
    "SELECT * FROM albums WHERE visibility = 'private' AND lower(client_email) = lower($1) ORDER BY created_at DESC",
    [email]
  );
}

export async function getAlbum(id: string): Promise<AlbumRow | undefined> {
  return queryOne<AlbumRow>("SELECT * FROM albums WHERE id = $1", [id]);
}

export async function photosForAlbum(albumId: string): Promise<PhotoRow[]> {
  return query<PhotoRow>("SELECT * FROM photos WHERE album_id = $1 ORDER BY sort_order ASC", [albumId]);
}

export async function coverPhoto(album: AlbumRow): Promise<PhotoRow | undefined> {
  const photos = await photosForAlbum(album.id);
  if (!photos.length) return undefined;
  if (album.cover_photo_id) {
    return photos.find((p) => p.id === album.cover_photo_id) ?? photos[0];
  }
  return photos[0];
}

export async function createAlbum(input: {
  title: string;
  dateLabel: string;
  category: string;
  visibility: Visibility;
  clientEmail?: string;
}): Promise<AlbumRow> {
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
  await exec(
    `INSERT INTO albums (id, title, date_label, category, visibility, client_email, cover_photo_id, sort_order, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [row.id, row.title, row.date_label, row.category, row.visibility, row.client_email, row.cover_photo_id, row.sort_order, row.created_at]
  );
  return row;
}

export async function updateAlbum(
  id: string,
  patch: Partial<Pick<AlbumRow, "title" | "date_label" | "category" | "visibility" | "client_email">>
): Promise<void> {
  // Liste blanche : seuls ces noms de colonnes peuvent finir dans la requête.
  const allowed = ["title", "date_label", "category", "visibility", "client_email"];
  const fields = Object.keys(patch).filter((f) => allowed.includes(f));
  if (!fields.length) return;
  const setClause = fields.map((f, i) => `${f} = $${i + 1}`).join(", ");
  const values = fields.map((f) => (patch as Record<string, unknown>)[f]);
  await exec(`UPDATE albums SET ${setClause} WHERE id = $${fields.length + 1}`, [...values, id]);
}

export async function deleteAlbum(id: string): Promise<void> {
  await exec("DELETE FROM albums WHERE id = $1", [id]);
}

export async function setCover(albumId: string, photoId: string): Promise<void> {
  await exec(
    "UPDATE albums SET cover_photo_id = $1 WHERE id = $2 AND EXISTS (SELECT 1 FROM photos WHERE id = $1 AND album_id = $2)",
    [photoId, albumId]
  );
}

export async function addPhoto(
  albumId: string,
  input: { src?: string | null; width: number; height: number; tone: string; caption: string }
): Promise<PhotoRow> {
  // Nouvelle photo = à la fin de l'album (MAX+1 reste juste après des suppressions).
  const countRow = await queryOne<{ c: string }>(
    "SELECT COALESCE(MAX(sort_order) + 1, 0) as c FROM photos WHERE album_id = $1",
    [albumId]
  );
  const row: PhotoRow = {
    id: uid("p"),
    album_id: albumId,
    src: input.src ?? null,
    width: input.width,
    height: input.height,
    tone: input.tone,
    caption: input.caption,
    sort_order: Number(countRow?.c ?? 0),
  };
  await exec(
    `INSERT INTO photos (id, album_id, src, width, height, tone, caption, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [row.id, row.album_id, row.src, row.width, row.height, row.tone, row.caption, row.sort_order]
  );
  return row;
}

/** Range les photos dans l'ordre donné (liste complète des identifiants de l'album). */
export async function reorderPhotos(albumId: string, orderedIds: string[]): Promise<void> {
  await exec(
    `UPDATE photos AS p SET sort_order = o.pos - 1
     FROM unnest($2::text[]) WITH ORDINALITY AS o(id, pos)
     WHERE p.id = o.id AND p.album_id = $1`,
    [albumId, orderedIds]
  );
}

export async function updatePhotoCaption(albumId: string, photoId: string, caption: string): Promise<void> {
  await exec("UPDATE photos SET caption = $1 WHERE id = $2 AND album_id = $3", [caption, photoId, albumId]);
}

export async function deletePhoto(photoId: string): Promise<PhotoRow | undefined> {
  return queryOne<PhotoRow>("DELETE FROM photos WHERE id = $1 RETURNING *", [photoId]);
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
