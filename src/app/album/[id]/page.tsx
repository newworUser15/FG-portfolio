import Link from "next/link";
import { notFound } from "next/navigation";
import { getAlbum, photosForAlbum } from "@/lib/data/albums";
import { decoratePhotos } from "@/lib/photo-view";
import { catFR } from "@/lib/format";
import AlbumViewer from "@/components/portfolio/AlbumViewer";

// Idem que la page d'accueil : cette page lit la base de données, on évite
// donc toute tentative de pré-génération statique au moment du build.
export const dynamic = "force-dynamic";

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const album = await getAlbum(id);
  if (!album || album.visibility !== "public") notFound();

  const photos = decoratePhotos(await photosForAlbum(album.id));

  return (
    <main className="mx-auto w-full max-w-[1120px] px-[clamp(16px,5vw,40px)]">
      <div className="pt-[30px]">
        <Link href="/" className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">
          ← Tout le travail
        </Link>
      </div>
      <header className="mb-6 border-b border-border py-[18px_0_26px] pb-[26px] pt-[18px]">
        <h1 className="m-0 text-[clamp(2rem,6vw,3.4rem)] font-light tracking-[-0.025em]">{album.title}</h1>
        <p className="mt-2.5 text-[13px] tracking-[0.04em] text-muted">
          {catFR(album.category)} · {album.date_label}
        </p>
      </header>
      <AlbumViewer photos={photos} />
      <div className="h-16" />
    </main>
  );
}
