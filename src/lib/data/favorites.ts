import { query, queryOne, exec } from "../db";

export async function favoriteIdsFor(userId: string): Promise<Set<string>> {
  const rows = await query<{ photo_id: string }>(
    "SELECT photo_id FROM favorites WHERE user_id = $1",
    [userId]
  );
  return new Set(rows.map((r) => r.photo_id));
}

export async function toggleFavorite(userId: string, photoId: string): Promise<boolean> {
  const existing = await queryOne(
    "SELECT 1 FROM favorites WHERE user_id = $1 AND photo_id = $2",
    [userId, photoId]
  );
  if (existing) {
    await exec("DELETE FROM favorites WHERE user_id = $1 AND photo_id = $2", [userId, photoId]);
    return false;
  }
  await exec("INSERT INTO favorites (user_id, photo_id) VALUES ($1, $2)", [userId, photoId]);
  return true;
}
