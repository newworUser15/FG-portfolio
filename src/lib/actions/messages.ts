"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "../auth/server";
import { ensureThread, addMessage, getThread } from "../data/messages";

const AUTO_REPLIES = [
  "Bien reçu — merci ! Je reviens vers vous très vite.",
  "Parfait, c’est noté. Je vous envoie les détails bientôt.",
  "Merci beaucoup ! À très vite.",
];

export async function sendClientMessageAction(text: string) {
  const user = await requireUser();
  const trimmed = text.trim();
  if (!trimmed) return { threadId: null };
  const thread = ensureThread(user.email, user.name);
  addMessage({ threadId: thread.id, from: "client", text: trimmed });
  revalidatePath("/client/messages");
  revalidatePath("/admin/messages");
  return { threadId: thread.id };
}

export async function sendAdminReplyAction(threadId: string, text: string) {
  await requireUser();
  const trimmed = text.trim();
  if (!trimmed) return;
  const thread = getThread(threadId);
  if (!thread) return;
  addMessage({ threadId, from: "admin", text: trimmed });
  revalidatePath("/client/messages");
  revalidatePath("/admin/messages");
}

export async function sendAutoReplyAction(threadId: string) {
  const thread = getThread(threadId);
  if (!thread) return;
  const reply = AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)];
  addMessage({ threadId, from: "admin", text: reply });
  revalidatePath("/client/messages");
  revalidatePath("/admin/messages");
}
