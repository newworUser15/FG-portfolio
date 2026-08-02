import type { PhotoRow } from "./data/albums";

export type PhotoVM = {
  id: string;
  aspect: string;
  bg: string;
  bgImage: string;
  caption: string;
  hasSrc: boolean;
  src?: string | null;
};

export function decoratePhoto(p: PhotoRow): PhotoVM {
  return {
    id: p.id,
    aspect: `${p.width} / ${p.height}`,
    bg: p.src ? "transparent" : p.tone,
    bgImage: p.src ? `url("${p.src}")` : `linear-gradient(160deg, ${p.tone}, #100f0d)`,
    caption: p.caption,
    hasSrc: !!p.src,
    src: p.src,
  };
}

export function decoratePhotos(photos: PhotoRow[]): PhotoVM[] {
  return photos.map(decoratePhoto);
}

// Stock placeholder reel used when a public category has no uploaded
// photos yet, so the homepage mosaic never looks empty.
export function stockReel(seed: number): PhotoVM[] {
  return [0, 1, 2, 3, 4, 5].map((i) => ({
    id: `stock-${seed}-${i}`,
    aspect: "4 / 5",
    bg: "#201d18",
    bgImage: `url("https://picsum.photos/seed/fgs${seed}r${i}/560/700")`,
    caption: "",
    hasSrc: true,
  }));
}
