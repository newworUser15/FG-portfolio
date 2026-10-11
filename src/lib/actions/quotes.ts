"use server";

import { revalidatePath } from "next/cache";
import { requireUser, requireAdmin } from "../auth/server";
import { getQuote, setQuoteStatus, createQuote } from "../data/quotes";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function respondToQuoteAction(quoteId: string, status: "accepted" | "declined") {
  const user = await requireUser();
  if (status !== "accepted" && status !== "declined") throw new Error("Statut invalide");
  const quote = await getQuote(String(quoteId));
  if (!quote || quote.client_email.toLowerCase() !== user.email.toLowerCase()) {
    throw new Error("Not found");
  }
  // Un devis déjà accepté ou refusé ne peut plus changer.
  if (quote.status !== "sent") return;
  await setQuoteStatus(quote.id, status);
  revalidatePath("/client/quotes");
  revalidatePath("/admin/quotes");
}

export type ComposeQuoteState = { error?: string; success?: boolean } | null;

export async function composeQuoteAction(
  _prev: ComposeQuoteState,
  formData: FormData
): Promise<ComposeQuoteState> {
  await requireAdmin();
  const clientEmail = String(formData.get("clientEmail") || "").trim().toLowerCase();
  const clientName = String(formData.get("clientName") || clientEmail).trim().slice(0, 100);
  const title = String(formData.get("title") || "").trim().slice(0, 150);
  if (!clientEmail || !title) {
    return { error: "Ajoutez un client et un titre." };
  }
  if (!EMAIL_RE.test(clientEmail)) {
    return { error: "E-mail du client invalide." };
  }
  const descs = formData.getAll("itemDesc").map(String);
  const qtys = formData.getAll("itemQty").map(String);
  const prices = formData.getAll("itemPrice").map(String);
  const items = descs
    .map((desc, i) => ({
      desc: desc.trim().slice(0, 300),
      qty: Math.max(0, Number(qtys[i]) || 0),
      price: Math.max(0, Number(prices[i]) || 0),
    }))
    .filter((it) => it.desc);
  if (!items.length) {
    return { error: "Ajoutez au moins une ligne au devis." };
  }

  await createQuote({ clientEmail, clientName, title, items });
  revalidatePath("/admin/quotes");
  revalidatePath("/client/quotes");
  return { success: true };
}
