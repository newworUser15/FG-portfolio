import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { threadFor, messagesForThread } from "@/lib/data/messages";
import ClientChat from "@/components/chat/ClientChat";

export default async function ClientMessagesPage() {
  const user = await getSession();
  if (!user) redirect("/login?next=/client/messages");

  const thread = await threadFor(user.email);
  const messages = thread ? await messagesForThread(thread.id) : [];

  return (
    <main className="mx-auto flex w-full max-w-[680px] flex-col px-[clamp(16px,5vw,40px)]" style={{ height: "calc(100vh - 56px)" }}>
      <div className="pt-6">
        <Link href="/client" className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">← Espace client</Link>
      </div>
      <header className="flex items-center gap-3 border-b border-border py-4">
        <div className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-paper text-[14px] tracking-[0.04em] text-ink">FG</div>
        <div>
          <div className="text-[16px]">Florian Gitton</div>
          <div className="text-[12px] text-muted">Photographe · répond en général sous 24h</div>
        </div>
      </header>
      <ClientChat
        initialMessages={messages.map((m) => ({ id: m.id, from: m.from_role, text: m.text, ts: m.ts }))}
      />
    </main>
  );
}
