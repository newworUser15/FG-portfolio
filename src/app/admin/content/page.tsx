import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { getSiteContent } from "@/lib/data/site-content";
import { DEFAULT_SITE_CONTENT } from "@/lib/site-content";
import SiteContentEditor from "@/components/admin/SiteContentEditor";

export default async function AdminContentPage() {
  const user = await getSession();
  if (!user || user.role !== "admin") redirect("/login?next=/admin/content");

  const content = await getSiteContent();

  return (
    <main className="mx-auto w-full max-w-[880px] px-[clamp(16px,5vw,40px)]">
      <div className="pt-[30px]">
        <Link href="/admin" className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">← Admin</Link>
      </div>
      <header className="pb-[26px] pt-[18px]">
        <h1 className="m-0 text-[clamp(1.9rem,6vw,3rem)] font-light tracking-[-0.02em]">Contenu du site</h1>
        <p className="mt-2.5 text-[14px] text-muted">
          Images de l&rsquo;accueil, texte « À propos », tarifs, coordonnées et types de séance.
        </p>
      </header>
      <SiteContentEditor initial={content} defaults={DEFAULT_SITE_CONTENT.images} />
    </main>
  );
}
