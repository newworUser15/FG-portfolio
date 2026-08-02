import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { listQuotesFor, itemsForQuote } from "@/lib/data/quotes";
import { prettyDate, money } from "@/lib/format";
import QuoteList, { type QuoteVM } from "@/components/quotes/QuoteList";

export default async function ClientQuotesPage() {
  const user = await getSession();
  if (!user) redirect("/login?next=/client/quotes");

  const quotes = await listQuotesFor(user.email);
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

  return (
    <main className="mx-auto w-full max-w-[760px] px-[clamp(16px,5vw,40px)]">
      <div className="pt-[30px]">
        <Link href="/client" className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">← Espace client</Link>
      </div>
      <header className="py-[18px_0_26px] pb-[26px] pt-[18px]">
        <h1 className="m-0 text-[clamp(1.9rem,6vw,3rem)] font-light tracking-[-0.02em]">Devis</h1>
      </header>

      {vms.length > 0 ? (
        <QuoteList quotes={vms} canRespond />
      ) : (
        <p className="p-[8px_0_80px] text-[15px] text-muted">Aucun devis pour le moment. Florian vous enverra ses estimations ici.</p>
      )}
    </main>
  );
}
