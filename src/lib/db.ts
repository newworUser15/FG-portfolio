import path from "node:path";
import fs from "node:fs";
import { Pool, type QueryResultRow } from "pg";

// Pool de connexions Postgres (base Supabase).
//
// Sur Vercel, chaque requête peut tourner dans une instance serverless
// différente : utilisez l'URL du "Transaction pooler" de Supabase (port 6543)
// et gardez un pool très petit par instance.
//
// Le pool est créé à la première requête (et pas au chargement du module)
// pour que `next build` fonctionne même sans DATABASE_URL.

declare global {
  var __fgsPool: Pool | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL n'est pas défini. Copiez l'URL de connexion Supabase (Transaction pooler) " +
        "dans .env.local en local et dans Vercel > Settings > Environment Variables (voir .env.example)."
    );
  }
  return new Pool({
    connectionString,
    // Connexion chiffrée (TLS) vers Supabase. DATABASE_SSL=false uniquement
    // pour une base Postgres locale sans TLS.
    ssl:
      process.env.DATABASE_SSL === "false"
        ? undefined
        : { rejectUnauthorized: false },
    // Petit pool par instance serverless ; le pooler Supabase mutualise le reste.
    max: Number(process.env.DATABASE_POOL_MAX || 2),
    idleTimeoutMillis: 10_000,
  });
}

function getPool(): Pool {
  if (!global.__fgsPool) global.__fgsPool = createPool();
  return global.__fgsPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const res = await getPool().query<T>(text, params);
  return res.rows;
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T | undefined> {
  const rows = await query<T>(text, params);
  return rows[0];
}

export async function exec(text: string, params: unknown[] = []): Promise<void> {
  await getPool().query(text, params);
}

export async function ensureSchema(): Promise<void> {
  const schemaPath = path.join(process.cwd(), "src", "lib", "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");
  await getPool().query(sql);
}

export async function closePool(): Promise<void> {
  if (global.__fgsPool) {
    await global.__fgsPool.end();
    global.__fgsPool = undefined;
  }
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
