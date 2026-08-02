"use server";

import { revalidatePath } from "next/cache";
import { requireUser, requireAdmin } from "../auth/server";
import { getQuote, setQuoteStatus, createQuote } from "../data/quotes";

export async function respondToQuoteAction(quoteId: string, status: "accepted" | "declined") {
  const user = await requireUser();
  const quote = await getQuote(quoteId);
  if (!quote || quote.client_email.toLowerCase() !== user.email.toLowerCase()) {
    throw new Error("Not found");
  }
  await setQuoteStatus(quoteId, status);
  revalidatePath("/client/quotes");
  revalidatePath("/admin/quotes");
}

export type ComposeQuoteState = { error?: string; success?: boolean } | null;

export async function composeQuoteAction(
  _prev: ComposeQuoteState,
  formData: FormData
): Promise<ComposeQuoteState> {
  await requireAdmin();
  const clientEmail = String(formData.get("clientEmail") || "");
  const clientName = String(formData.get("clientName") || clientEmail);
  const title = String(formData.get("title") || "");
  if (!clientEmail || !title) {
    return { error: "Ajoutez un client et un titre." };
  }
  const descs = formData.getAll("itemDesc").map(String);
  const qtys = formData.getAll("itemQty").map(String);
  const prices = formData.getAll("itemPrice").map(String);
  const items = descs
    .map((desc, i) => ({ desc, qty: Number(qtys[i]) || 0, price: Number(prices[i]) || 0 }))
    .filter((it) => it.desc.trim());

  await createQuote({ clientEmail, clientName, title, items });
  revalidatePath("/admin/quotes");
  return { success: true };
}
