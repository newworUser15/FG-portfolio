import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { listAlbumsWithCounts, coverPhoto } from "@/lib/data/albums";
import { listAllAppointments } from "@/lib/data/appointments";
import { catFR } from "@/lib/format";
import { createAlbumAction } from "@/lib/actions/albums";

export default async function AdminAlbumsPage() {
  const user = await getSession();
  if (!user || user.role !== "admin") redirect("/login?next=/admin");

  const albums = await listAlbumsWithCounts();
  const pendingCount = (await listAllAppointments()).filter((a) => a.status === "pending").length;
  const albumsWithCovers = await Promise.all(
    albums.map(async (a) => ({ album: a, cover: await coverPhoto(a) }))
  );

  return (
    <main className="mx-auto w-full max-w-[1120px] px-[clamp(16px,5vw,40px)]">
      <header className="flex flex-wrap items-end justify-between gap-4 py-[clamp(40px,8vh,76px)_0_clamp(20px,3vh,32px)] pt-[clamp(40px,8vh,76px)] pb-[clamp(20px,3vh,32px)]">
        <div>
          <p className="mb-3.5 text-[11px] tracking-[0.28em] uppercase text-muted">Admin</p>
          <h1 className="m-0 text-[clamp(2rem,6vw,3.2rem)] font-light tracking-[-0.02em]">Albums</h1>
        </div>
        <form action={createAlbumAction}>
          <button type="submit" className="bg-paper px-5 py-[13px] text-[11px] tracking-[0.18em] uppercase text-ink hover:bg-rust">
            + Nouvel album
          </button>
        </form>
      </header>

      <div className="mb-[clamp(24px,4vh,38px)] flex flex-wrap gap-2">
        <span className="bg-paper px-[15px] py-[9px] text-[11px] tracking-[0.14em] uppercase text-ink">Albums</span>
        <Link href="/admin/appointments" className="flex items-center gap-1.5 border border-border bg-surface-3 px-[15px] py-[9px] text-[11px] tracking-[0.14em] uppercase text-muted-2 hover:border-paper hover:text-paper">
          Rendez-vous
          {pendingCount > 0 && (
            <span className="rounded-full bg-rust px-1.5 py-[1px] text-[10px] text-surface-3">{pendingCount}</span>
          )}
        </Link>
        <Link href="/admin/messages" className="border border-border bg-surface-3 px-[15px] py-[9px] text-[11px] tracking-[0.14em] uppercase text-muted-2 hover:border-paper hover:text-paper">
          Messages
        </Link>
        <Link href="/admin/quotes" className="border border-border bg-surface-3 px-[15px] py-[9px] text-[11px] tracking-[0.14em] uppercase text-muted-2 hover:border-paper hover:text-paper">
          Devis
        </Link>
        <Link href="/admin/content" className="border border-border bg-surface-3 px-[15px] py-[9px] text-[11px] tracking-[0.14em] uppercase text-muted-2 hover:border-paper hover:text-paper">
          Contenu du site
        </Link>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[clamp(12px,3vw,20px)] pb-[72px]">
        {albumsWithCovers.map(({ album: a, cover }) => {
          const pub = a.visibility === "public";
          return (
            <Link key={a.id} href={`/admin/album/${a.id}`} className="border border-border bg-surface hover:border-paper">
              <div
                className="relative aspect-[4/3] overflow-hidden bg-cover bg-center"
                style={{
                  backgroundColor: cover && !cover.src ? cover.tone : "#201D18",
                  backgroundImage: cover?.src ? `url("${cover.src}")` : cover ? `linear-gradient(160deg, ${cover.tone}, #100f0d)` : "none",
                }}
              >
                <span
                  className="absolute top-2 left-2 px-2 py-1 text-[9px] tracking-[0.14em] uppercase"
                  style={{ background: "rgba(15,14,12,0.92)", color: pub ? "#3F7A52" : "#B05E3B" }}
                >
                  {pub ? "Public" : "Privé"}
                </span>
              </div>
              <div className="p-[12px_14px_14px]">
                <div className="text-[15px]">{a.title}</div>
                <div className="mt-[3px] text-[11px] tracking-[0.03em] text-muted">{catFR(a.category)} · {a.photo_count ?? 0} photos</div>
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
