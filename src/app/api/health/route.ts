import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { supabaseSecretKey } from "@/lib/storage/supabase";

// Page de diagnostic : /api/health
// Indique ce qui manque pour que le site fonctionne, SANS afficher aucun
// secret (seulement "présent / absent" et des codes d'erreur).
export const dynamic = "force-dynamic";

const REQUIRED_ENV = ["SESSION_SECRET", "DATABASE_URL", "SUPABASE_URL"] as const;
const TABLES = [
  "users", "albums", "photos", "favorites", "appointments", "message_threads",
  "messages", "quotes", "quote_items", "login_attempts", "site_content",
];

function explainDbError(err: unknown): string {
  const e = err as { code?: string; message?: string };
  const code = e?.code ?? "";
  const msg = String(e?.message ?? "");
  if (msg.includes("DATABASE_URL n'est pas défini")) return "DATABASE_URL absent dans Vercel.";
  if (code === "ENOTFOUND" || code === "EAI_AGAIN")
    return "Adresse de la base introuvable. Utilisez l'URL « Transaction pooler » de Supabase (…pooler.supabase.com:6543), pas « Direct connection ».";
  if (code === "ENETUNREACH" || code === "ETIMEDOUT" || code === "ECONNREFUSED")
    return "Base injoignable. Utilisez l'URL « Transaction pooler » de Supabase (port 6543).";
  if (code === "28P01") return "Mot de passe de la base incorrect dans DATABASE_URL (remplacez bien [YOUR-PASSWORD]).";
  if (code === "3D000") return "Nom de base incorrect dans DATABASE_URL (doit finir par /postgres).";
  if (msg.includes("Tenant or user not found")) return "Identifiant incorrect : l'utilisateur doit être « postgres.<id-du-projet> » (copiez l'URL telle quelle depuis Supabase).";
  if (msg.includes("Invalid URL") || code === "ERR_INVALID_URL")
    return "DATABASE_URL mal formée (caractère spécial dans le mot de passe ? Remplacez-le par sa version encodée, ex. @ → %40).";
  return `Erreur ${code || "inconnue"}${msg ? " : " + msg.slice(0, 160) : ""}`;
}

export async function GET() {
  const env: Record<string, string> = Object.fromEntries(REQUIRED_ENV.map((k) => [k, process.env[k] ? "présent" : "ABSENT"]));
  env["SUPABASE_SECRET_KEY"] = supabaseSecretKey() ? "présent" : "ABSENT";

  let database = "ok";
  let missingTables: string[] = [];
  try {
    const rows = await query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
    );
    const present = new Set(rows.map((r) => r.table_name));
    missingTables = TABLES.filter((t) => !present.has(t));
  } catch (err) {
    database = explainDbError(err);
  }

  let storage = "non vérifié";
  if (process.env.SUPABASE_URL && supabaseSecretKey()) {
    try {
      const base = process.env.SUPABASE_URL.replace(/\/+$/, "");
      const bucket = process.env.SUPABASE_BUCKET || "photos";
      const key = supabaseSecretKey()!;
      const res = await fetch(`${base}/storage/v1/bucket/${bucket}`, {
        headers: { Authorization: `Bearer ${key}`, apikey: key },
        cache: "no-store",
      });
      await res.arrayBuffer().catch(() => undefined);
      storage =
        res.ok ? "ok"
        : res.status === 404 || res.status === 400 ? `Bucket « ${bucket} » introuvable : lancez supabase/setup.sql.`
        : res.status === 401 || res.status === 403 ? "Clé secrète Supabase invalide (SUPABASE_SECRET_KEY : clé « secret » sb_secret_…, ou ancienne clé « service_role »)."
        : `Erreur ${res.status}`;
    } catch {
      storage = "SUPABASE_URL injoignable (vérifiez l'adresse https://xxxx.supabase.co).";
    }
  }

  const problems = [
    ...Object.entries(env).filter(([, v]) => v === "ABSENT").map(([k]) => `Variable ${k} absente dans Vercel (Settings > Environment Variables), puis Redeploy.`),
    ...(database !== "ok" ? [database] : []),
    ...(database === "ok" && missingTables.length ? [`Tables manquantes (${missingTables.join(", ")}) : lancez supabase/setup.sql dans Supabase > SQL Editor.`] : []),
    ...(storage !== "ok" && storage !== "non vérifié" ? [storage] : []),
  ];

  return NextResponse.json(
    { ok: problems.length === 0, problems, env, database, missingTables, storage },
    { status: problems.length ? 500 : 200, headers: { "Cache-Control": "no-store" } }
  );
}
