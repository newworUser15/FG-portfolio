import path from "node:path";
import fs from "node:fs";
import { Pool, type QueryResultRow } from "pg";

// Postgres connection pool (Amazon RDS / Aurora). Amplify's SSR compute
// runs on Lambda with a read-only, ephemeral filesystem, so a file-based
// database (the original SQLite version of this app) cannot work there —
// every write, and even the first `CREATE TABLE`, needs a real network
// database instead.
//
// The pool is created lazily (on first query), not at module load. Next.js
// imports route modules at build time to collect metadata, without ever
// running a request — eagerly connecting here would break `next build` in
// any environment where DATABASE_URL isn't set at build time.

declare global {
  var __fgsPool: Pool | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    // TEMP DIAGNOSTIC — remove once the Amplify env var propagation issue
    // is confirmed/fixed. Logs only key NAMES (never values) so nothing
    // sensitive ends up in CloudWatch.
    console.error(
      "[diag] process.env keys visible to this Lambda:",
      Object.keys(process.env).sort().join(", ")
    );
    throw new Error(
      "DATABASE_URL is not set. Point it at your RDS/Aurora Postgres instance " +
        "(see .env.example) — set it in Amplify Hosting > App settings > Environment variables."
    );
  }
  return new Pool({
    connectionString,
    // RDS/Aurora endpoints use certs from Amazon's own CA; skip strict
    // verification unless you've installed the RDS CA bundle.
    ssl:
      process.env.DATABASE_SSL === "false"
        ? undefined
        : { rejectUnauthorized: false },
    // Lambda invocations are single-request-at-a-time per container, so keep
    // the per-container pool small. Put RDS Proxy in front in production to
    // avoid exhausting RDS connections under concurrent Lambda invocations.
    max: Number(process.env.DATABASE_POOL_MAX || 3),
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
