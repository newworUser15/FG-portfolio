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

/** Vérifie le type et la taille annoncés d'une image avant de préparer l'envoi. */
export function checkImageFile(file: { name: string; type: string; size: number }): { ext: string } | { error: string } {
  const ext = ALLOWED_IMAGE_TYPES[file.type];
  if (!ext) return { error: `« ${file.name} » : format non pris en charge (JPEG, PNG, WebP, AVIF ou GIF).` };
  if (!(file.size > 0) || file.size > MAX_UPLOAD_BYTES) {
    return { error: `« ${file.name} » dépasse ${MAX_UPLOAD_BYTES / 1024 / 1024} Mo.` };
  }
  return { ext };
}

/** Vrai si `key` est un nom généré par nous (`<prefix><uuid>.<ext>`). */
export function isGeneratedKey(key: string, prefix: string): boolean {
  if (typeof key !== "string" || !key.startsWith(prefix)) return false;
  return /^[0-9a-f-]{36}\.(jpg|png|webp|avif|gif)$/.test(key.slice(prefix.length));
}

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

/**
 * Clé secrète Supabase : nouveau nom `SUPABASE_SECRET_KEY` (clés « sb_secret_… »,
 * ajouté par l'intégration Supabase de Vercel) ou ancien nom
 * `SUPABASE_SERVICE_ROLE_KEY` (clé « service_role »). Les deux marchent.
 */
export function supabaseSecretKey(): string | undefined {
  return process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || undefined;
}

function authHeaders(): Record<string, string> {
  const key = supabaseSecretKey();
  if (!key) {
    throw new Error("SUPABASE_SECRET_KEY n'est pas défini. Ajoutez la clé secrète Supabase dans .env.local et dans Vercel > Settings > Environment Variables.");
  }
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
  // On ne demande que le premier octet, et on lit entièrement la réponse
  // (annuler le flux bloque la requête dans Next.js).
  const res = await fetch(publicUrlFor(key), { headers: { Range: "bytes=0-0" }, cache: "no-store" });
  await res.arrayBuffer().catch(() => undefined);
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
