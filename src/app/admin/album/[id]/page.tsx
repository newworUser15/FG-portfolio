import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { getAlbum, photosForAlbum } from "@/lib/data/albums";
import { decoratePhotos } from "@/lib/photo-view";
import AlbumManager from "@/components/admin/AlbumManager";

export default async function AdminAlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user || user.role !== "admin") redirect("/login?next=/admin");

  const { id } = await params;
  const album = await getAlbum(id);
  if (!album) notFound();

  const photoRows = await photosForAlbum(album.id);
  const photos = decoratePhotos(photoRows).map((p, idx) => ({
    ...p,
    isCover: album.cover_photo_id ? album.cover_photo_id === p.id : idx === 0,
  }));

  return (
    <main className="mx-auto w-full max-w-[1120px] px-[clamp(16px,5vw,40px)]">
      <div className="pt-[30px]">
        <Link href="/admin" className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">← Albums</Link>
      </div>
      <AlbumManager album={album} photos={photos} />
    </main>
  );
}
