"use client";

import { useState, useTransition } from "react";
import { quoteStatusMeta } from "@/lib/status";
import { respondToQuoteAction } from "@/lib/actions/quotes";

export type QuoteVM = {
  id: string;
  title: string;
  clientName: string;
  prettyDate: string;
  status: string;
  total: string;
  itemCount: number;
  items: { desc: string; qtyPrice: string; amount: string }[];
};

export default function QuoteList({
  quotes,
  canRespond,
  showClientName = false,
}: {
  quotes: QuoteVM[];
  canRespond: boolean;
  showClientName?: boolean;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const active = quotes.find((q) => q.id === activeId) ?? null;
  const meta = active ? quoteStatusMeta(active.status) : null;

  const respond = (status: "accepted" | "declined") => {
    if (!active) return;
    startTransition(async () => {
      await respondToQuoteAction(active.id, status);
      setActiveId(null);
    });
  };

  return (
    <>
      <div className="flex flex-col gap-2.5 pb-16">
        {quotes.map((q) => {
          const m = quoteStatusMeta(q.status);
          return (
            <div
              key={q.id}
              onClick={() => setActiveId(q.id)}
              className="flex cursor-pointer items-center justify-between gap-3.5 border border-border bg-surface p-[18px] hover:border-paper"
            >
              <div className="flex-1">
                <div className="text-[16px]">{q.title}</div>
                <div className="mt-1 text-[12px] tracking-[0.03em] text-muted">
                  {showClientName ? `${q.clientName} · ${q.prettyDate}` : `${q.prettyDate} · ${q.itemCount} articles`}
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 text-right">
                <span className="whitespace-nowrap px-[11px] py-1 text-[10px] tracking-[0.12em] uppercase" style={{ color: m.color, background: m.bg }}>
                  {m.label}
                </span>
                <span className="text-[17px] font-light">{q.total}</span>
              </div>
            </div>
          );
        })}
      </div>

      {active && meta && (
        <div onClick={() => setActiveId(null)} className="fixed inset-0 z-[95] flex items-center justify-center bg-black/45 p-4 box-border">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[560px] bg-ink" style={{ maxHeight: "90vh", overflowY: "auto" }}>
            <div className="p-[clamp(20px,5vw,30px)]">
              <div className="flex items-start justify-between gap-3.5">
                <div>
                  <span className="px-[11px] py-[5px] text-[11px] tracking-[0.14em] uppercase" style={{ color: meta.color, background: meta.bg }}>
                    {meta.label}
                  </span>
                  <h2 className="m-0 mt-3.5 mb-1 text-[clamp(1.5rem,5vw,2.1rem)] font-light tracking-[-0.02em]">{active.title}</h2>
                  <p className="m-0 text-[13px] text-muted">{showClientName ? `${active.clientName} · ` : ""}{active.prettyDate}</p>
                </div>
                <button onClick={() => setActiveId(null)} aria-label="Fermer" className="border-none bg-transparent text-[22px] leading-none text-muted">✕</button>
              </div>
              <div className="my-[22px] border-t border-border">
                {active.items.map((it, i) => (
                  <div key={i} className="flex items-start justify-between gap-3.5 border-b border-[#242120] py-3.5">
                    <div>
                      <div className="text-[15px]">{it.desc}</div>
                      <div className="mt-[3px] text-[12px] text-muted">{it.qtyPrice}</div>
                    </div>
                    <div className="whitespace-nowrap text-[15px]">{it.amount}</div>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-4">
                  <span className="text-[11px] tracking-[0.16em] uppercase text-muted">Total</span>
                  <span className="text-[24px] font-light">{active.total}</span>
                </div>
              </div>
              {canRespond && active.status === "sent" && (
                <div className="mt-2 flex gap-2.5">
                  <button disabled={pending} onClick={() => respond("accepted")} className="flex-1 bg-paper p-[15px] text-[11px] tracking-[0.18em] uppercase text-ink hover:bg-success">
                    Accepter
                  </button>
                  <button disabled={pending} onClick={() => respond("declined")} className="flex-1 border p-[15px] text-[11px] tracking-[0.18em] uppercase hover:bg-danger hover:text-ink" style={{ borderColor: "#5A3A34", color: "#B0322B", background: "#1A1815" }}>
                    Refuser
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
