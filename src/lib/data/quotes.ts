import { query, queryOne, exec, uid } from "../db";

export type QuoteStatus = "sent" | "accepted" | "declined";

export type QuoteRow = {
  id: string;
  client_email: string;
  client_name: string;
  title: string;
  date: string;
  status: QuoteStatus;
  created_at: number;
};

export type QuoteItemRow = {
  id: string;
  quote_id: string;
  description: string;
  qty: number;
  price: number;
  sort_order: number;
};

export async function listQuotesFor(email: string): Promise<QuoteRow[]> {
  return query<QuoteRow>(
    "SELECT * FROM quotes WHERE lower(client_email) = lower($1) ORDER BY created_at DESC",
    [email]
  );
}

export async function listAllQuotes(): Promise<QuoteRow[]> {
  return query<QuoteRow>("SELECT * FROM quotes ORDER BY created_at DESC");
}

export async function getQuote(id: string): Promise<QuoteRow | undefined> {
  return queryOne<QuoteRow>("SELECT * FROM quotes WHERE id = $1", [id]);
}

export async function itemsForQuote(quoteId: string): Promise<QuoteItemRow[]> {
  const rows = await query<QuoteItemRow>(
    "SELECT * FROM quote_items WHERE quote_id = $1 ORDER BY sort_order ASC",
    [quoteId]
  );
  return rows.map((r) => ({ ...r, qty: Number(r.qty), price: Number(r.price) }));
}

export async function quoteTotal(quoteId: string): Promise<number> {
  const items = await itemsForQuote(quoteId);
  return items.reduce((t, it) => t + it.qty * it.price, 0);
}

export async function createQuote(input: {
  clientEmail: string;
  clientName: string;
  title: string;
  items: { desc: string; qty: number; price: number }[];
}): Promise<QuoteRow> {
  const row: QuoteRow = {
    id: uid("q"),
    client_email: input.clientEmail,
    client_name: input.clientName,
    title: input.title,
    date: new Date().toISOString().slice(0, 10),
    status: "sent",
    created_at: Date.now(),
  };
  await exec(
    `INSERT INTO quotes (id, client_email, client_name, title, date, status, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [row.id, row.client_email, row.client_name, row.title, row.date, row.status, row.created_at]
  );
  for (let idx = 0; idx < input.items.length; idx++) {
    const it = input.items[idx];
    await exec(
      `INSERT INTO quote_items (id, quote_id, description, qty, price, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uid("qi"), row.id, it.desc, it.qty, it.price, idx]
    );
  }
  return row;
}

export async function setQuoteStatus(id: string, status: QuoteStatus): Promise<void> {
  await exec("UPDATE quotes SET status = $1 WHERE id = $2", [status, id]);
}
