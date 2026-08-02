"use client";

import { useState } from "react";
import QuoteList, { type QuoteVM } from "@/components/quotes/QuoteList";
import ComposeQuoteModal from "./ComposeQuoteModal";

export default function AdminQuotesPanel({
  quotes,
  clients,
}: {
  quotes: QuoteVM[];
  clients: { email: string; name: string }[];
}) {
  const [composing, setComposing] = useState(false);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3.5 py-[18px_0_26px] pb-[26px] pt-[18px]">
        <h1 className="m-0 text-[clamp(1.9rem,6vw,3rem)] font-light tracking-[-0.02em]">Devis</h1>
        <button onClick={() => setComposing(true)} className="bg-paper px-[18px] py-3 text-[11px] tracking-[0.16em] uppercase text-ink hover:bg-rust">
          + Nouveau devis
        </button>
      </header>

      {quotes.length > 0 ? (
        <QuoteList quotes={quotes} canRespond={false} showClientName />
      ) : (
        <p className="p-[8px_0_80px] text-[15px] text-muted">Aucun devis pour le moment. Créez-en un pour envoyer une estimation à un client.</p>
      )}

      {composing && <ComposeQuoteModal clients={clients} onClose={() => setComposing(false)} />}
    </>
  );
}
