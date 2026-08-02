import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { listAllQuotes, itemsForQuote } from "@/lib/data/quotes";
import { listClients } from "@/lib/data/users";
import { prettyDate, money } from "@/lib/format";
import type { QuoteVM } from "@/components/quotes/QuoteList";
import AdminQuotesPanel from "@/components/admin/AdminQuotesPanel";

export default async function AdminQuotesPage() {
  const user = await getSession();
  if (!user || user.role !== "admin") redirect("/login?next=/admin");

  const quotes = await listAllQuotes();
  const vms: QuoteVM[] = await Promise.all(
    quotes.map(async (q) => {
      const items = await itemsForQuote(q.id);
      return {
        id: q.id,
        title: q.title,
        clientName: q.client_name,
        prettyDate: prettyDate(q.date),
        status: q.status,
        total: money(items.reduce((t, it) => t + it.qty * it.price, 0)),
        itemCount: items.length,
        items: items.map((it) => ({
          desc: it.description,
          qtyPrice: `${it.qty} × ${money(it.price)}`,
          amount: money(it.qty * it.price),
        })),
      };
    })
  );
  const clients = (await listClients()).map((c) => ({ email: c.email, name: c.name }));

  return (
    <main className="mx-auto w-full max-w-[820px] px-[clamp(16px,5vw,40px)]">
      <div className="pt-[30px]">
        <Link href="/admin" className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">← Admin</Link>
      </div>
      <AdminQuotesPanel quotes={vms} clients={clients} />
    </main>
  );
}
