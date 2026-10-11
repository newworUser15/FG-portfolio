// Stockage des photos dans Supabase Storage (API REST, sans dépendance).
//
// Les photos ne transitent PAS par le serveur Next.js : le serveur délivre
// une URL d'envoi signée (valable 2 h, pour un seul fichier), puis le
// navigateur de l'admin envoie le fichier directement à Supabase. Cela évite
// les limites de taille des requêtes sur Vercel (~4,5 Mo).
//
// À utiliser UNIQUEMENT côté serveur : la clé "service_role" donne un accès
// complet au projet Supabase et ne doit jamais être envoyée au navigateur.

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 Mo par photo

function env(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(`${name} n'est pas défini. Ajoutez-le dans .env.local (en local) et dans Vercel > Settings > Environment Variables.`);
  }
  return v;
}

function supabaseUrl(): string {
  return env("SUPABASE_URL").replace(/\/+$/, "");
}

export function bucketName(): string {
  return process.env.SUPABASE_BUCKET || "photos";
}

function authHeaders(): Record<string, string> {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  return { Authorization: `Bearer ${key}`, apikey: key };
}

function encodePath(key: string): string {
  return key.split("/").map(encodeURIComponent).join("/");
}

/** URL publique (lecture) d'un fichier du bucket. */
export function publicUrlFor(key: string): string {
  return `${supabaseUrl()}/storage/v1/object/public/${bucketName()}/${encodePath(key)}`;
}

/** Retrouve la clé de stockage à partir d'une URL publique (null si l'URL ne vient pas de notre bucket). */
export function keyFromPublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  let prefix: string;
  try {
    prefix = `${supabaseUrl()}/storage/v1/object/public/${bucketName()}/`;
  } catch {
    return null;
  }
  if (!url.startsWith(prefix)) return null;
  return url.slice(prefix.length).split("/").map(decodeURIComponent).join("/");
}

/** Crée une URL signée permettant au navigateur d'envoyer UN fichier à `key`. */
export async function createSignedUploadUrl(key: string): Promise<string> {
  const res = await fetch(
    `${supabaseUrl()}/storage/v1/object/upload/sign/${bucketName()}/${encodePath(key)}`,
    { method: "POST", headers: { ...authHeaders(), "Content-Type": "application/json" }, body: "{}" }
  );
  if (!res.ok) {
    throw new Error(`Supabase Storage : impossible de préparer l'envoi (${res.status}) ${await res.text()}`);
  }
  const { url } = (await res.json()) as { url: string };
  return `${supabaseUrl()}/storage/v1${url}`;
}

/** Vérifie qu'un fichier a bien été envoyé à `key`. */
export async function objectExists(key: string): Promise<boolean> {
  const res = await fetch(publicUrlFor(key), { headers: { Range: "bytes=0-0" }, cache: "no-store" });
  await res.body?.cancel();
  return res.ok;
}

/** Supprime des fichiers du bucket (les erreurs sont journalisées, pas bloquantes). */
export async function deleteObjects(keys: string[]): Promise<void> {
  const list = keys.filter(Boolean);
  if (!list.length) return;
  try {
    const res = await fetch(`${supabaseUrl()}/storage/v1/object/${bucketName()}`, {
      method: "DELETE",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: list }),
    });
    if (!res.ok) console.error("Suppression Supabase Storage échouée", res.status, await res.text());
  } catch (err) {
    console.error("Suppression Supabase Storage échouée", err);
  }
}

/** Crée le bucket public s'il n'existe pas encore (appelé par `npm run db:migrate`). */
export async function ensureBucket(): Promise<"created" | "exists"> {
  const name = bucketName();
  const get = await fetch(`${supabaseUrl()}/storage/v1/bucket/${name}`, { headers: authHeaders() });
  if (get.ok) return "exists";
  const res = await fetch(`${supabaseUrl()}/storage/v1/bucket`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({
      id: name,
      name,
      public: true,
      file_size_limit: MAX_UPLOAD_BYTES,
      allowed_mime_types: Object.keys(ALLOWED_IMAGE_TYPES),
    }),
  });
  if (!res.ok) throw new Error(`Impossible de créer le bucket "${name}" (${res.status}) ${await res.text()}`);
  return "created";
}
