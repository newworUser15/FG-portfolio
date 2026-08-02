"use client";

import type { PhotoVM } from "@/lib/photo-view";

export default function Marquee({
  photos,
  onOpen,
}: {
  photos: PhotoVM[];
  onOpen: (index: number) => void;
}) {
  const doubled = [...photos, ...photos.map((p) => ({ ...p, id: p.id + "-dup" }))];
  return (
    <div className="fgs-marquee-row">
      <div className="fgs-marquee-track">
        {doubled.map((p, i) => (
          <div
            key={p.id}
            onClick={() => onOpen(i % photos.length)}
            className="fgs-marquee-tile hover:opacity-[0.88]"
            style={{ aspectRatio: p.aspect }}
          >
            <div
              className="h-full w-full bg-cover bg-center"
              style={{ background: p.bg, backgroundImage: p.bgImage, backgroundSize: "cover", backgroundPosition: "center" }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
