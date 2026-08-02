"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { composeQuoteAction, type ComposeQuoteState } from "@/lib/actions/quotes";
import { useActionState } from "react";

type Item = { desc: string; qty: number; price: number };

export default function ComposeQuoteModal({
  clients,
  onClose,
}: {
  clients: { email: string; name: string }[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [clientEmail, setClientEmail] = useState("");
  const [title, setTitle] = useState("");
  const [items, setItems] = useState<Item[]>([{ desc: "", qty: 1, price: 0 }]);
  const [state, formAction, pending] = useActionState<ComposeQuoteState, FormData>(
    async (prev, formData) => {
      const result = await composeQuoteAction(prev, formData);
      if (result?.success) {
        router.refresh();
        onClose();
      }
      return result;
    },
    null
  );

  const total = items.reduce((t, it) => t + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
  const clientName = clients.find((c) => c.email === clientEmail)?.name || "";

  return (
    <div onClick={onClose} className="fixed inset-0 z-[96] flex items-center justify-center bg-black/45 p-4 box-border">
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[600px] bg-ink" style={{ maxHeight: "92vh", overflowY: "auto" }}>
        <div className="p-[clamp(20px,5vw,30px)]">
          <div className="mb-[22px] flex items-center justify-between">
            <h2 className="m-0 text-[clamp(1.5rem,5vw,2.1rem)] font-light tracking-[-0.02em]">Nouveau devis</h2>
            <button onClick={onClose} aria-label="Fermer" className="border-none bg-transparent text-[22px] leading-none text-muted">✕</button>
          </div>
          <form action={formAction} className="flex flex-col gap-4">
            <input type="hidden" name="clientEmail" value={clientEmail} />
            <input type="hidden" name="clientName" value={clientName} />
            <div>
              <label className="mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted">Client</label>
              <select value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} className="fgs-input">
                <option value="">Sélectionner un client…</option>
                {clients.map((c) => <option key={c.email} value={c.email}>{c.name} ({c.email})</option>)}
              </select>
            </div>
            <div>
              <label className="mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted">Titre</label>
              <input type="text" name="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ex. Mariage — Journée complète" className="fgs-input" />
            </div>
            <div>
              <label className="mb-2.5 block text-[11px] tracking-[0.16em] uppercase text-muted">Articles</label>
              <div className="flex flex-col gap-2">
                {items.map((it, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <input
                      type="text" name="itemDesc" value={it.desc}
                      onChange={(e) => setItems((arr) => arr.map((x, idx) => (idx === i ? { ...x, desc: e.target.value } : x)))}
                      placeholder="Description" className="min-w-0 flex-1 border border-border-2 bg-surface p-[10px_11px] text-[16px] outline-none"
                    />
                    <input
                      type="number" name="itemQty" value={it.qty}
                      onChange={(e) => setItems((arr) => arr.map((x, idx) => (idx === i ? { ...x, qty: Number(e.target.value) } : x)))}
                      className="w-[52px] border border-border-2 bg-surface p-[10px_6px] text-center text-[16px] outline-none"
                    />
                    <input
                      type="number" name="itemPrice" value={it.price}
                      onChange={(e) => setItems((arr) => arr.map((x, idx) => (idx === i ? { ...x, price: Number(e.target.value) } : x)))}
                      placeholder="$" className="w-[74px] border border-border-2 bg-surface p-[10px_8px] text-right text-[16px] outline-none"
                    />
                    <button type="button" onClick={() => setItems((arr) => arr.filter((_, idx) => idx !== i))} className="border-none bg-transparent px-0.5 text-[18px] leading-none text-faint hover:text-danger">×</button>
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => setItems((arr) => [...arr, { desc: "", qty: 1, price: 0 }])} className="mt-2.5 border-none bg-transparent p-0 text-[12px] tracking-[0.06em] text-rust hover:text-paper">
                + Ajouter un article
              </button>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3.5">
              <span className="text-[11px] tracking-[0.16em] uppercase text-muted">Total</span>
              <span className="text-[22px] font-light">{total.toLocaleString("fr-FR")} $</span>
            </div>
            {state?.error && <div className="text-[13px] text-danger">{state.error}</div>}
            <button type="submit" disabled={pending} className="fgs-btn-primary">Envoyer le devis</button>
          </form>
        </div>
      </div>
    </div>
  );
}
