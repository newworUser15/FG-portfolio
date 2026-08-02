import path from "node:path";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";

// Single shared SQLite connection for the whole server process.
// Uses Node's built-in `node:sqlite` (Node 22+) — no native/binary
// dependency to install or download, which keeps the app easy to run
// anywhere Node runs.

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "app.db");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

declare global {
  var __fgsDb: DatabaseSync | undefined;
}

function createConnection(): DatabaseSync {
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  return db;
}

export const db = global.__fgsDb ?? createConnection();
if (process.env.NODE_ENV !== "production") global.__fgsDb = db;

export function ensureSchema() {
  const schemaPath = path.join(process.cwd(), "src", "lib", "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");
  db.exec(sql);
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
