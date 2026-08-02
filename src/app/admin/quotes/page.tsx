import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { listAllQuotes, itemsForQuote, quoteTotal } from "@/lib/data/quotes";
import { listClients } from "@/lib/data/users";
import { prettyDate, money } from "@/lib/format";
import type { QuoteVM } from "@/components/quotes/QuoteList";
import AdminQuotesPanel from "@/components/admin/AdminQuotesPanel";

export default async function AdminQuotesPage() {
  const user = await getSession();
  if (!user || user.role !== "admin") redirect("/login?next=/admin");

  const quotes = listAllQuotes();
  const vms: QuoteVM[] = quotes.map((q) => ({
    id: q.id,
    title: q.title,
    clientName: q.client_name,
    prettyDate: prettyDate(q.date),
    status: q.status,
    total: money(quoteTotal(q.id)),
    itemCount: itemsForQuote(q.id).length,
    items: itemsForQuote(q.id).map((it) => ({
      desc: it.description,
      qtyPrice: `${it.qty} × ${money(it.price)}`,
      amount: money(it.qty * it.price),
    })),
  }));
  const clients = listClients().map((c) => ({ email: c.email, name: c.name }));

  return (
    <main className="mx-auto w-full max-w-[820px] px-[clamp(16px,5vw,40px)]">
      <div className="pt-[30px]">
        <Link href="/admin" className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">← Admin</Link>
      </div>
      <AdminQuotesPanel quotes={vms} clients={clients} />
    </main>
  );
}
