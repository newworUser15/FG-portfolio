"use client";

import ChatThread, { type ChatMessage } from "./ChatThread";
import { sendAdminReplyAction } from "@/lib/actions/messages";

export default function AdminChat({
  threadId,
  initialMessages,
}: {
  threadId: string;
  initialMessages: ChatMessage[];
}) {
  return (
    <ChatThread
      initialMessages={initialMessages}
      viewerRole="admin"
      onSend={async (text) => { await sendAdminReplyAction(threadId, text); return { threadId }; }}
      placeholder="Répondre…"
      emptyLabel="Aucun message pour le moment."
    />
  );
}
