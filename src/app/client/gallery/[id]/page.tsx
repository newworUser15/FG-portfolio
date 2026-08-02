import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { getAlbum, photosForAlbum } from "@/lib/data/albums";
import { favoriteIdsFor } from "@/lib/data/favorites";
import { toggleFavoriteAction } from "@/lib/actions/favorites";

export default async function ClientGalleryPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) redirect("/login");

  const { id } = await params;
  const album = await getAlbum(id);
  if (!album || album.visibility !== "public" && album.visibility !== "private") notFound();
  const isOwner = album.client_email.toLowerCase() === user.email.toLowerCase();
  if (album.visibility !== "private" || (!isOwner && user.role !== "admin")) notFound();

  const photos = await photosForAlbum(album.id);
  const favorites = await favoriteIdsFor(user.sub);

  return (
    <main className="mx-auto w-full max-w-[1120px] px-[clamp(16px,5vw,40px)]">
      <div className="pt-[30px]">
        <Link href="/client" className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">← Galeries</Link>
      </div>
      <header className="mb-6 border-b border-border pb-[26px] pt-[18px]">
        <h1 className="m-0 text-[clamp(1.9rem,6vw,3.2rem)] font-light tracking-[-0.025em]">{album.title}</h1>
        <p className="mt-2.5 text-[13px] tracking-[0.04em] text-muted">
          {album.date_label} · touchez une photo pour l&rsquo;agrandir · ♥ pour ajouter aux favoris
        </p>
      </header>

      <div style={{ columnWidth: "clamp(160px,44vw,260px)", columnGap: "clamp(8px,2vw,14px)" }}>
        {photos.map((p) => {
          const fav = favorites.has(p.id);
          return (
            <div key={p.id} className="mb-[clamp(8px,2vw,14px)]" style={{ breakInside: "avoid" }}>
              <div
                className="w-full min-h-[120px] cursor-zoom-in overflow-hidden bg-cover bg-center hover:opacity-90"
                style={{
                  aspectRatio: `${p.width} / ${p.height}`,
                  backgroundColor: p.src ? "transparent" : p.tone,
                  backgroundImage: p.src ? `url("${p.src}")` : `linear-gradient(160deg, ${p.tone}, #100f0d)`,
                }}
              />
              <div className="flex items-center justify-between pt-[7px] px-0.5">
                <form action={toggleFavoriteAction.bind(null, p.id, album.id)}>
                  <button type="submit" className="border-none bg-transparent p-[2px_4px] text-[15px]" style={{ color: fav ? "#B05E3B" : "#A8A49B" }}>
                    {fav ? "♥" : "♡"}
                  </button>
                </form>
                {p.src && (
                  <a href={p.src} download={p.caption} className="text-[10px] tracking-[0.14em] uppercase text-muted hover:text-paper">
                    Télécharger
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="h-16" />
    </main>
  );
}
