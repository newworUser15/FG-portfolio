"use client";

import ChatThread, { type ChatMessage } from "./ChatThread";
import { sendClientMessageAction } from "@/lib/actions/messages";

export default function ClientChat({ initialMessages }: { initialMessages: ChatMessage[] }) {
  return (
    <ChatThread
      initialMessages={initialMessages}
      viewerRole="client"
      onSend={(text) => sendClientMessageAction(text)}
      placeholder="Écrire un message…"
      emptyLabel="Dites bonjour — lancez la conversation ci-dessous."
    />
  );
}
