"use client";

import { useState } from "react";
import { useUi } from "@/components/ui/UiProvider";
import Marquee from "@/components/Marquee";
import Lightbox from "@/components/Lightbox";
import type { PhotoVM } from "@/lib/photo-view";
import type { SiteContent } from "@/lib/site-content";

export type GenreData = {
  category: string;
  label: string;
  reel: (PhotoVM & { delay: string })[];
  modalPhotos: PhotoVM[];
};

function CrossfadeReel({ reel }: { reel: (PhotoVM & { delay: string })[] }) {
  return (
    <div className="fgs-tile-crossfade">
      {reel.map((r) => (
        <div
          key={r.id}
          className="fgs-tile-crossfade-item"
          style={{ backgroundImage: r.bgImage, animationDelay: r.delay }}
        />
      ))}
    </div>
  );
}

export default function PortfolioHome({ genres, images }: { genres: GenreData[]; images: SiteContent["images"] }) {
  const { openInfo } = useUi();
  const [galleryModal, setGalleryModal] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ photos: PhotoVM[]; index: number } | null>(null);

  const byCat = Object.fromEntries(genres.map((g) => [g.category, g]));
  const activeGenre = galleryModal ? byCat[galleryModal] : null;

  return (
    <main className="flex h-full w-full flex-col">
      <div className="fgs-mosaic">
        <div className="fgs-col fgs-colA">
          <div
            onClick={() => openInfo("about")}
            className="fgs-tile fgs-pos-bottom fgs-scrim-bottom"
            style={{ backgroundColor: "#0c0b0a", backgroundImage: `url("${images.aboutTile}")`, backgroundPosition: "center 38%" }}
          >
            <div className="fgs-label flex-col items-center gap-1 text-center">
              <span style={{ fontWeight: 300, letterSpacing: "0.22em", fontSize: "clamp(15px,2.2vw,26px)" }}>FLORIAN GITTON</span>
              <span style={{ fontWeight: 400, letterSpacing: "0.18em", fontSize: "clamp(8px,1vw,11px)", color: "#D9CFC4" }}>AUTOUR D&apos;UN CLICHÉ</span>
            </div>
          </div>
        </div>

        <div className="fgs-col fgs-colB">
          <div onClick={() => setGalleryModal("Portraits")} className="fgs-tile fgs-t-portraits fgs-pos-top fgs-scrim-top">
            <CrossfadeReel reel={byCat.Portraits.reel} />
            <div className="fgs-label">{byCat.Portraits.label}</div>
          </div>
          <div onClick={() => setGalleryModal("Street")} className="fgs-tile fgs-t-doc fgs-pos-bottom fgs-scrim-bottom">
            <CrossfadeReel reel={byCat.Street.reel} />
            <div className="fgs-label">{byCat.Street.label}</div>
          </div>
        </div>

        <div className="fgs-col fgs-colC">
          <div onClick={() => setGalleryModal("Landscapes")} className="fgs-tile fgs-t-mode fgs-pos-top fgs-scrim-top">
            <CrossfadeReel reel={byCat.Landscapes.reel} />
            <div className="fgs-label">{byCat.Landscapes.label}</div>
          </div>
          <div onClick={() => setGalleryModal("Weddings")} className="fgs-tile fgs-t-wedding fgs-pos-bottom fgs-scrim-bottom">
            <CrossfadeReel reel={byCat.Weddings.reel} />
            <div className="fgs-label">{byCat.Weddings.label}</div>
          </div>
        </div>

        <div className="fgs-col fgs-colD">
          <div
            onClick={() => openInfo("services")}
            className="fgs-tile fgs-t-services fgs-pos-top fgs-scrim-top"
            style={{ backgroundColor: "#201d18", backgroundImage: `url("${images.servicesTile}")` }}
          >
            <div className="fgs-label">Services</div>
          </div>
          <div
            onClick={() => openInfo("contact")}
            className="fgs-tile fgs-t-contact fgs-pos-bottom fgs-scrim-bottom"
            style={{ backgroundColor: "#201d18", backgroundImage: `url("${images.contactTile}")` }}
          >
            <div className="fgs-label">Contact</div>
          </div>
        </div>
      </div>

      {activeGenre && (
        <div
          onClick={() => setGalleryModal(null)}
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 box-border"
          style={{ background: "rgba(20,19,17,0.5)" }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-[860px] flex-col bg-ink"
            style={{ maxHeight: "92vh" }}
          >
            <div className="flex items-center justify-between gap-3.5 border-b border-border px-[clamp(18px,4vw,28px)] py-[clamp(18px,4vw,26px)]">
              <h2 className="m-0 text-[clamp(1.6rem,5vw,2.3rem)] font-light tracking-[-0.02em]">{activeGenre.label}</h2>
              <button onClick={() => setGalleryModal(null)} aria-label="Fermer" className="border-none bg-transparent text-[24px] leading-none text-muted hover:text-paper">✕</button>
            </div>
            <div className="overflow-y-auto p-[clamp(14px,3vw,22px)]">
              {activeGenre.modalPhotos.length === 0 ? (
                <p className="p-[30px_4px] text-center text-[15px] text-muted">Aucune photo dans cette collection pour le moment.</p>
              ) : (
                <Marquee
                  photos={activeGenre.modalPhotos}
                  onOpen={(index) => setLightbox({ photos: activeGenre.modalPhotos, index })}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {lightbox && (
        <Lightbox
          photos={lightbox.photos}
          index={lightbox.index}
          onClose={() => setLightbox(null)}
          onStep={(delta) =>
            setLightbox((s) =>
              s ? { ...s, index: (s.index + delta + s.photos.length) % s.photos.length } : s
            )
          }
        />
      )}
    </main>
  );
}
