import { db } from "../db";

export function favoriteIdsFor(userId: string): Set<string> {
  const rows = db
    .prepare("SELECT photo_id FROM favorites WHERE user_id = ?")
    .all(userId) as { photo_id: string }[];
  return new Set(rows.map((r) => r.photo_id));
}

export function toggleFavorite(userId: string, photoId: string): boolean {
  const existing = db
    .prepare("SELECT 1 FROM favorites WHERE user_id = ? AND photo_id = ?")
    .get(userId, photoId);
  if (existing) {
    db.prepare("DELETE FROM favorites WHERE user_id = ? AND photo_id = ?").run(
      userId,
      photoId
    );
    return false;
  }
  db.prepare("INSERT INTO favorites (user_id, photo_id) VALUES (?, ?)").run(
    userId,
    photoId
  );
  return true;
}
