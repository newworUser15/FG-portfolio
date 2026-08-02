"use client";

import { useState } from "react";
import Marquee from "@/components/Marquee";
import Lightbox from "@/components/Lightbox";
import type { PhotoVM } from "@/lib/photo-view";

export default function AlbumViewer({ photos }: { photos: PhotoVM[] }) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  return (
    <>
      <Marquee photos={photos} onOpen={setLightboxIndex} />
      {lightboxIndex !== null && (
        <Lightbox
          photos={photos}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onStep={(delta) => setLightboxIndex((i) => (i === null ? i : (i + delta + photos.length) % photos.length))}
        />
      )}
    </>
  );
}
