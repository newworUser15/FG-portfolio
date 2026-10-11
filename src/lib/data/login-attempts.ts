import { queryOne, exec } from "../db";

// Compteur d'échecs de connexion stocké en base : fonctionne même quand
// l'hébergeur (Vercel) lance plusieurs instances du serveur en parallèle.

export async function countRecentFailures(email: string, minutes: number): Promise<number> {
  const since = Date.now() - minutes * 60 * 1000;
  const row = await queryOne<{ c: string }>(
    "SELECT COUNT(*) AS c FROM login_attempts WHERE email = $1 AND ts > $2",
    [email, since]
  );
  return Number(row?.c ?? 0);
}

export async function recordFailure(email: string): Promise<void> {
  await exec("INSERT INTO login_attempts (email, ts) VALUES ($1, $2)", [email, Date.now()]);
  // Ménage : on ne garde pas les tentatives de plus d'un jour.
  await exec("DELETE FROM login_attempts WHERE ts < $1", [Date.now() - 24 * 60 * 60 * 1000]);
}

export async function clearFailures(email: string): Promise<void> {
  await exec("DELETE FROM login_attempts WHERE email = $1", [email]);
}
