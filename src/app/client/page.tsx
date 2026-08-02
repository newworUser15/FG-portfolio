import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { listPrivateAlbumsFor, listAlbums, coverPhoto } from "@/lib/data/albums";
import { catFR } from "@/lib/format";
import OpenBookingButton from "@/components/ui/OpenBookingButton";

export default async function ClientDashboard() {
  const user = await getSession();
  if (!user) redirect("/login?next=/client");

  const isAdmin = user.role === "admin";
  const albums = isAdmin
    ? (await listAlbums()).filter((a) => a.visibility === "private")
    : await listPrivateAlbumsFor(user.email);
  const albumsWithCovers = await Promise.all(
    albums.map(async (a) => ({ album: a, cover: await coverPhoto(a) }))
  );

  return (
    <main className="mx-auto w-full max-w-[1120px] px-[clamp(16px,5vw,40px)]">
      <header className="py-[clamp(40px,8vh,80px)_0_clamp(24px,4vh,40px)] pt-[clamp(40px,8vh,80px)] pb-[clamp(24px,4vh,40px)]">
        <p className="mb-3.5 text-[11px] tracking-[0.28em] uppercase text-muted">Espace client</p>
        <h1 className="m-0 text-[clamp(2rem,6vw,3.2rem)] font-light tracking-[-0.02em]">Bienvenue, {user.name.split(" ")[0]}.</h1>
        <p className="mt-3.5 text-[16px] font-light text-muted-2">
          Galeries, rendez-vous, messages et devis — tout au même endroit.
        </p>
      </header>

      <div className="mb-[clamp(28px,5vh,48px)] grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        <OpenBookingButton className="cursor-pointer bg-paper p-[18px_16px] text-left text-ink hover:bg-rust">
          <div className="mb-3.5 text-[22px] leading-none">＋</div>
          <div className="text-[13px] tracking-[0.04em]">Réserver une séance</div>
          <div className="mt-[3px] text-[11px]" style={{ color: "rgba(15,14,12,0.6)" }}>Choisir une date et une heure</div>
        </OpenBookingButton>
        <Link href="/client/appointments" className="cursor-pointer border border-border bg-surface p-[18px_16px] hover:border-paper">
          <div className="mb-3.5 text-[20px] leading-none">📅</div>
          <div className="text-[13px] tracking-[0.04em]">Rendez-vous</div>
          <div className="mt-[3px] text-[11px] text-muted">Vos réservations</div>
        </Link>
        <Link href="/client/messages" className="cursor-pointer border border-border bg-surface p-[18px_16px] hover:border-paper">
          <div className="mb-3.5 text-[20px] leading-none">💬</div>
          <div className="text-[13px] tracking-[0.04em]">Messages</div>
          <div className="mt-[3px] text-[11px] text-muted">Discuter avec Florian</div>
        </Link>
        <Link href="/client/quotes" className="cursor-pointer border border-border bg-surface p-[18px_16px] hover:border-paper">
          <div className="mb-3.5 text-[20px] leading-none">💰</div>
          <div className="text-[13px] tracking-[0.04em]">Devis</div>
          <div className="mt-[3px] text-[11px] text-muted">Consulter et répondre</div>
        </Link>
      </div>

      <h2 className="m-0 mb-[18px] text-[12px] font-normal tracking-[0.22em] uppercase">Vos galeries</h2>
      {albumsWithCovers.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-[clamp(12px,3vw,22px)] pb-16">
          {albumsWithCovers.map(({ album: a, cover }) => {
            return (
              <Link key={a.id} href={`/client/gallery/${a.id}`} className="cursor-pointer hover:opacity-[0.92]">
                <div
                  className="mb-3 aspect-[4/3] overflow-hidden bg-cover bg-center"
                  style={{
                    backgroundColor: cover && !cover.src ? cover.tone : "#201D18",
                    backgroundImage: cover?.src ? `url("${cover.src}")` : cover ? `linear-gradient(160deg, ${cover.tone}, #100f0d)` : "none",
                  }}
                />
                <div className="text-[16px] tracking-[0.01em]">{a.title}</div>
                <div className="mt-[3px] text-[12px] tracking-[0.04em] text-muted">
                  {a.date_label} · {catFR(a.category)}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="p-[20px_0_80px] text-[15px] text-muted">Aucune galerie pour le moment. Votre photographe les partagera ici.</p>
      )}
    </main>
  );
}
