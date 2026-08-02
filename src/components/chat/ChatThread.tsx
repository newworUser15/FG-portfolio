"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { fmtTime } from "@/lib/format";

export type ChatMessage = { id: string; from: "client" | "admin"; text: string; ts: number };

export default function ChatThread({
  initialMessages,
  viewerRole,
  onSend,
  onAfterSend,
  placeholder,
  emptyLabel,
}: {
  initialMessages: ChatMessage[];
  viewerRole: "client" | "admin";
  onSend: (text: string) => Promise<{ threadId: string | null } | void>;
  onAfterSend?: (threadId: string) => Promise<void>;
  placeholder: string;
  emptyLabel: string;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [, startTransition] = useTransition();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Merges fresh server data (new thread, admin reply) into local optimistic state.
  useEffect(() => setMessages(initialMessages), [initialMessages]); // eslint-disable-line react-hooks/set-state-in-effect

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    const optimistic: ChatMessage = { id: "tmp-" + Date.now(), from: viewerRole, text, ts: Date.now() };
    setMessages((m) => [...m, optimistic]);
    startTransition(async () => {
      const result = await onSend(text);
      if (onAfterSend && result && "threadId" in result && result.threadId) {
        setTyping(true);
        setTimeout(async () => {
          await onAfterSend!(result.threadId!);
          setTyping(false);
        }, 1600);
      }
    });
  };

  return (
    <>
      <div ref={scrollRef} className="flex flex-1 flex-col gap-2.5 overflow-y-auto px-0.5 py-5">
        {messages.length === 0 && (
          <p className="p-[30px_0] text-center text-[14px] text-muted">{emptyLabel}</p>
        )}
        {messages.map((m) => {
          const mine = m.from === viewerRole;
          return (
            <div key={m.id} className="flex" style={{ justifyContent: mine ? "flex-end" : "flex-start" }}>
              <div>
                <div
                  className="max-w-[78%] p-[10px_14px] text-[14px] leading-[1.45]"
                  style={{
                    borderRadius: 16,
                    borderBottomRightRadius: mine ? 4 : 16,
                    borderBottomLeftRadius: mine ? 16 : 4,
                    background: mine ? "#F2EEE6" : "#1A1815",
                    color: mine ? "#0F0E0C" : "#F2EEE6",
                    border: mine ? "none" : "1px solid #2A2722",
                  }}
                >
                  {m.text}
                </div>
                <div className="mt-[3px] text-[10px] text-faint" style={{ textAlign: mine ? "right" : "left" }}>
                  {fmtTime(m.ts)}
                </div>
              </div>
            </div>
          );
        })}
        {typing && (
          <div className="flex justify-start">
            <div className="border border-border bg-surface p-[10px_14px] text-[13px] text-muted" style={{ borderRadius: 16, borderBottomLeftRadius: 4 }}>
              Florian est en train d&rsquo;écrire…
            </div>
          </div>
        )}
      </div>
      <div className="flex gap-2.5 border-t border-border py-[14px_0_20px] pt-[14px] pb-5">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder={placeholder}
          className="flex-1 border border-border-2 bg-surface p-[13px_15px] text-[16px] outline-none"
          style={{ borderRadius: 22 }}
        />
        <button
          onClick={send}
          className="bg-paper px-5 text-[13px] tracking-[0.08em] text-ink hover:bg-rust"
          style={{ borderRadius: 22 }}
        >
          Envoyer
        </button>
      </div>
    </>
  );
}
