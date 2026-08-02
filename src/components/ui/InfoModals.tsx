"use client";

import { useUi } from "./UiProvider";
import { STUDIO_EMAIL, STUDIO_PHONE, STUDIO_PHONE_LABEL, STUDIO_INSTAGRAM } from "@/lib/constants";

function ModalShell({
  onClose,
  maxWidth = 560,
  children,
}: {
  onClose: () => void;
  maxWidth?: number;
  children: React.ReactNode;
}) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/45 p-4 box-border"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full overflow-y-auto bg-ink"
        style={{ maxWidth }}
      >
        {children}
      </div>
    </div>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button
      onClick={onClose}
      aria-label="Fermer"
      className="border-none bg-transparent text-[22px] leading-none text-muted cursor-pointer"
    >
      ✕
    </button>
  );
}

export default function InfoModals() {
  const { infoModal, closeInfo, openBooking } = useUi();

  if (!infoModal) return null;

  if (infoModal === "about") {
    return (
      <ModalShell onClose={closeInfo}>
        <div className="p-[clamp(22px,5vw,34px)]">
          <div className="mb-5 flex items-start justify-between gap-3.5">
            <h2 className="m-0 text-[clamp(1.7rem,5vw,2.4rem)] font-light tracking-[-0.02em]">À propos</h2>
            <CloseButton onClose={closeInfo} />
          </div>
          <div
            className="mb-[22px] aspect-[16/10] bg-cover bg-center"
            style={{
              backgroundColor: "#26221C",
              backgroundImage: "url('https://picsum.photos/seed/fgs452/900/560')",
            }}
          />
          <p className="mb-4 text-[16px] font-light leading-[1.65] text-muted-2">
            Je fais des photographies prises sans précipitation — celles vers lesquelles on revient. Basé entre la
            côte et la ville, je travaille en argentique et en numérique, et ce qui compte le plus pour moi, ce sont
            les petits moments vrais qui se glissent entre les instants prévus.
          </p>
          <p className="text-[16px] font-light leading-[1.65] text-muted-2">
            Mon travail a été publié dans la presse indépendante et figure dans des collections privées. Disponible
            pour des commandes, de l’éditorial et des mariages partout dans le monde.
          </p>
        </div>
      </ModalShell>
    );
  }

  if (infoModal === "services") {
    const services = [
      { title: "Séance portrait", detail: "2 heures · à partir de 420 $" },
      { title: "Reportage mariage", detail: "Journée complète · à partir de 2 400 $" },
      { title: "Éditorial / commercial", detail: "Demi-journée ou journée complète · sur devis" },
    ];
    return (
      <ModalShell onClose={closeInfo}>
        <div className="p-[clamp(22px,5vw,34px)]">
          <div className="mb-5 flex items-start justify-between gap-3.5">
            <h2 className="m-0 text-[clamp(1.7rem,5vw,2.4rem)] font-light tracking-[-0.02em]">Services</h2>
            <CloseButton onClose={closeInfo} />
          </div>
          <div className="mb-6 flex flex-col gap-3.5">
            {services.map((s) => (
              <div key={s.title} className="border-t border-border pt-3.5">
                <div className="text-[16px]">{s.title}</div>
                <div className="mt-[3px] text-[13px] text-muted">{s.detail}</div>
              </div>
            ))}
          </div>
          <button onClick={openBooking} className="fgs-btn-primary w-full">
            Réserver une séance
          </button>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell onClose={closeInfo}>
      <div className="p-[clamp(22px,5vw,34px)]">
        <div className="mb-[18px] flex items-start justify-between gap-3.5">
          <h2 className="m-0 text-[clamp(1.7rem,5vw,2.4rem)] font-light tracking-[-0.02em]">Travaillons ensemble</h2>
          <CloseButton onClose={closeInfo} />
        </div>
        <p className="mb-[22px] text-[16px] font-light text-muted-2">
          Pour les commandes, réservations et demandes de tirages —
        </p>
        <a
          href={`mailto:${STUDIO_EMAIL}`}
          className="block w-fit border-b border-rust pb-[3px] text-[clamp(1.1rem,3vw,1.6rem)] font-light hover:text-rust"
        >
          {STUDIO_EMAIL}
        </a>
        <a
          href={`tel:${STUDIO_PHONE}`}
          className="mt-4 block w-fit text-[clamp(1.1rem,3vw,1.6rem)] font-light hover:text-rust"
        >
          {STUDIO_PHONE_LABEL}
        </a>
        <div className="mt-7 flex flex-wrap gap-2.5">
          <button onClick={openBooking} className="fgs-btn-primary px-5 py-[13px] w-auto">
            Réserver une séance
          </button>
        </div>
        <div className="mt-[26px] flex gap-6 text-[11px] tracking-[0.18em] uppercase text-muted">
          <a href={STUDIO_INSTAGRAM} target="_blank" rel="noreferrer" className="hover:text-paper">
            Instagram · @Florian_wizi
          </a>
          <span className="hover:text-paper">Facebook · Autour d&apos;un cliché</span>
        </div>
      </div>
    </ModalShell>
  );
}
