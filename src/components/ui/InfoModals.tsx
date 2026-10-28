"use client";

import { useUi } from "./UiProvider";
import { paragraphs, telHref, type SiteContent } from "@/lib/site-content";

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

export default function InfoModals({ content }: { content: SiteContent }) {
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
              backgroundImage: `url("${content.images.aboutModal}")`,
            }}
          />
          {paragraphs(content.aboutText).map((p, i) => (
            <p key={i} className="mb-4 whitespace-pre-line text-[16px] font-light leading-[1.65] text-muted-2 last:mb-0">
              {p}
            </p>
          ))}
        </div>
      </ModalShell>
    );
  }

  if (infoModal === "services") {
    const services = content.services;
    return (
      <ModalShell onClose={closeInfo}>
        <div className="p-[clamp(22px,5vw,34px)]">
          <div className="mb-5 flex items-start justify-between gap-3.5">
            <h2 className="m-0 text-[clamp(1.7rem,5vw,2.4rem)] font-light tracking-[-0.02em]">Services</h2>
            <CloseButton onClose={closeInfo} />
          </div>
          <div className="mb-6 flex flex-col gap-3.5">
            {services.map((s, i) => (
              <div key={i} className="border-t border-border pt-3.5">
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
        {content.contact.intro && (
          <p className="mb-[22px] text-[16px] font-light text-muted-2">{content.contact.intro}</p>
        )}
        <a
          href={`mailto:${content.contact.email}`}
          className="block w-fit break-all border-b border-rust pb-[3px] text-[clamp(1.1rem,3vw,1.6rem)] font-light hover:text-rust"
        >
          {content.contact.email}
        </a>
        {content.contact.phone && (
          <a
            href={`tel:${telHref(content.contact.phone)}`}
            className="mt-4 block w-fit text-[clamp(1.1rem,3vw,1.6rem)] font-light hover:text-rust"
          >
            {content.contact.phone}
          </a>
        )}
        <div className="mt-7 flex flex-wrap gap-2.5">
          <button onClick={openBooking} className="fgs-btn-primary px-5 py-[13px] w-auto">
            Réserver une séance
          </button>
        </div>
        <div className="mt-[26px] flex flex-wrap gap-x-6 gap-y-2 text-[11px] tracking-[0.18em] uppercase text-muted">
          {content.contact.instagramLabel && (content.contact.instagramUrl ? (
            <a href={content.contact.instagramUrl} target="_blank" rel="noreferrer" className="hover:text-paper">
              {content.contact.instagramLabel}
            </a>
          ) : (
            <span>{content.contact.instagramLabel}</span>
          ))}
          {content.contact.facebookLabel && (content.contact.facebookUrl ? (
            <a href={content.contact.facebookUrl} target="_blank" rel="noreferrer" className="hover:text-paper">
              {content.contact.facebookLabel}
            </a>
          ) : (
            <span>{content.contact.facebookLabel}</span>
          ))}
        </div>
      </div>
    </ModalShell>
  );
}
