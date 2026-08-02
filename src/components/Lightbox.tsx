"use client";

import { useEffect } from "react";
import type { PhotoVM } from "@/lib/photo-view";

export default function Lightbox({
  photos,
  index,
  onClose,
  onStep,
}: {
  photos: PhotoVM[];
  index: number;
  onClose: () => void;
  onStep: (delta: number) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onStep(1);
      else if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onStep]);

  const photo = photos[index];
  if (!photo) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ background: "rgba(20,19,17,0.97)" }}
    >
      <button
        onClick={onClose}
        aria-label="Fermer"
        className="fixed z-[2] border-none bg-transparent p-3 text-[26px] leading-none text-[#cfccc4]"
        style={{ top: "max(12px, env(safe-area-inset-top,0px))", right: "max(12px, env(safe-area-inset-right,0px))" }}
      >
        ✕
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onStep(-1); }}
        aria-label="Photo précédente"
        className="fixed top-1/2 z-[2] -translate-y-1/2 border-none bg-transparent p-2.5 text-[40px] leading-none text-[#cfccc4]"
        style={{ left: "max(12px, 2vw)" }}
      >
        ‹
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onStep(1); }}
        aria-label="Photo suivante"
        className="fixed top-1/2 z-[2] -translate-y-1/2 border-none bg-transparent p-2.5 text-[40px] leading-none text-[#cfccc4]"
        style={{ right: "max(12px, 2vw)" }}
      >
        ›
      </button>
      <div onClick={(e) => e.stopPropagation()} className="flex max-w-[92vw] flex-col items-center gap-3.5">
        <div className="flex items-center justify-center">
          <div
            className="bg-contain bg-center bg-no-repeat"
            style={{
              width: "min(90vw, 1100px)",
              height: "min(80vh, 800px)",
              backgroundColor: photo.bg,
              backgroundImage: photo.bgImage,
            }}
          />
        </div>
        <div className="flex w-full items-center justify-between text-[12px] tracking-[0.06em]" style={{ color: "#9b988f" }}>
          <span>{photo.caption}</span>
          <span>{index + 1} / {photos.length}</span>
        </div>
      </div>
    </div>
  );
}
