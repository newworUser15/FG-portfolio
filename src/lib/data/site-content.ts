import { cache } from "react";
import { queryOne, exec } from "../db";
import { DEFAULT_SITE_CONTENT, normalizeSiteContent, type SiteContent } from "../site-content";

const KEY = "site";

/**
 * Lit le contenu du site (une seule lecture par requête grâce à `cache`).
 * En cas de problème de base (table pas encore créée, coupure…), le site
 * s'affiche avec le contenu par défaut au lieu de planter.
 */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  try {
    const row = await queryOne<{ value: unknown }>("SELECT value FROM site_content WHERE key = $1", [KEY]);
    return normalizeSiteContent(row?.value ?? DEFAULT_SITE_CONTENT);
  } catch (err) {
    console.error("Lecture du contenu du site impossible, contenu par défaut utilisé.", err);
    return DEFAULT_SITE_CONTENT;
  }
});

export async function saveSiteContent(content: SiteContent): Promise<void> {
  await exec(
    `INSERT INTO site_content (key, value, updated_at) VALUES ($1, $2::jsonb, $3)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at`,
    [KEY, JSON.stringify(content), Date.now()]
  );
}
