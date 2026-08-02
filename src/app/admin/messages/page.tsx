import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { listThreads, lastMessage, getThread, messagesForThread } from "@/lib/data/messages";
import { fmtTime } from "@/lib/format";
import AdminChat from "@/components/chat/AdminChat";

export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ thread?: string }>;
}) {
  const user = await getSession();
  if (!user || user.role !== "admin") redirect("/login?next=/admin");

  const { thread: threadId } = await searchParams;
  const activeThread = threadId ? await getThread(threadId) : undefined;

  if (activeThread) {
    const messages = await messagesForThread(activeThread.id);
    return (
      <main className="mx-auto w-full max-w-[920px] px-[clamp(16px,5vw,40px)]">
        <div className="pt-6">
          <Link href="/admin" className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">← Admin</Link>
        </div>
        <div className="flex flex-col" style={{ height: "calc(100vh - 120px)" }}>
          <header className="flex items-center gap-3 border-b border-border py-3">
            <Link href="/admin/messages" aria-label="Retour" className="border-none bg-transparent px-1 text-[20px] leading-none text-muted-2">‹</Link>
            <div>
              <div className="text-[16px]">{activeThread.client_name}</div>
              <div className="text-[12px] text-muted">{activeThread.client_email}</div>
            </div>
          </header>
          <AdminChat
            threadId={activeThread.id}
            initialMessages={messages.map((m) => ({ id: m.id, from: m.from_role, text: m.text, ts: m.ts }))}
          />
        </div>
      </main>
    );
  }

  const threads = await Promise.all(
    (await listThreads()).map(async (t) => {
      const last = await lastMessage(t.id);
      return {
        id: t.id,
        clientName: t.client_name,
        preview: last ? (last.from_role === "admin" ? "Vous : " : "") + last.text : "Aucun message pour le moment",
        time: last ? fmtTime(last.ts) : "",
        initials: (t.client_name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase(),
        unread: !!last && last.from_role === "client",
      };
    })
  );

  return (
    <main className="mx-auto w-full max-w-[920px] px-[clamp(16px,5vw,40px)]">
      <div className="pt-6">
        <Link href="/admin" className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">← Admin</Link>
      </div>
      <header className="py-[18px_0_20px] pt-[18px] pb-5">
        <h1 className="m-0 text-[clamp(1.9rem,6vw,3rem)] font-light tracking-[-0.02em]">Boîte de réception</h1>
      </header>
      {threads.length > 0 ? (
        <div className="mb-[72px] border border-border bg-surface-3">
          {threads.map((t) => (
            <Link
              key={t.id}
              href={`/admin/messages?thread=${t.id}`}
              className="flex items-center gap-3 border-b border-[#242120] p-[14px_12px] hover:bg-[#201E1A]"
            >
              <div className="flex h-[44px] w-[44px] flex-none items-center justify-center rounded-full bg-surface-2 text-[14px] text-muted-2">
                {t.initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px]">{t.clientName}</span>
                  <span className="flex-none text-[11px] text-faint">{t.time}</span>
                </div>
                <div className="mt-[3px] overflow-hidden text-ellipsis whitespace-nowrap text-[13px] text-muted">{t.preview}</div>
              </div>
              {t.unread && <span className="h-2 w-2 flex-none rounded-full bg-rust" />}
            </Link>
          ))}
        </div>
      ) : (
        <p className="p-[8px_0_80px] text-[15px] text-muted">Aucune conversation pour le moment.</p>
      )}
    </main>
  );
}
