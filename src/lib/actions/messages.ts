"use server";

import { revalidatePath } from "next/cache";
import { requireUser, requireAdmin } from "../auth/server";
import { ensureThread, addMessage, getThread } from "../data/messages";

const MAX_MESSAGE_LENGTH = 2000;

export async function sendClientMessageAction(text: string) {
  const user = await requireUser();
  const trimmed = String(text ?? "").trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!trimmed) return { threadId: null };
  const thread = await ensureThread(user.email, user.name);
  await addMessage({ threadId: thread.id, from: "client", text: trimmed });
  revalidatePath("/client/messages");
  revalidatePath("/admin/messages");
  return { threadId: thread.id };
}

// Seul l'admin (Florian) peut répondre au nom du studio.
export async function sendAdminReplyAction(threadId: string, text: string) {
  await requireAdmin();
  const trimmed = String(text ?? "").trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!trimmed) return;
  const thread = await getThread(String(threadId));
  if (!thread) return;
  await addMessage({ threadId: thread.id, from: "admin", text: trimmed });
  revalidatePath("/client/messages");
  revalidatePath("/admin/messages");
}
