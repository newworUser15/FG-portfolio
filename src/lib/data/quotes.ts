import { db, uid } from "../db";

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

export function listQuotesFor(email: string): QuoteRow[] {
  return db
    .prepare(
      "SELECT * FROM quotes WHERE lower(client_email) = lower(?) ORDER BY created_at DESC"
    )
    .all(email) as QuoteRow[];
}

export function listAllQuotes(): QuoteRow[] {
  return db
    .prepare("SELECT * FROM quotes ORDER BY created_at DESC")
    .all() as QuoteRow[];
}

export function getQuote(id: string): QuoteRow | undefined {
  return db.prepare("SELECT * FROM quotes WHERE id = ?").get(id) as
    | QuoteRow
    | undefined;
}

export function itemsForQuote(quoteId: string): QuoteItemRow[] {
  return db
    .prepare("SELECT * FROM quote_items WHERE quote_id = ? ORDER BY sort_order ASC")
    .all(quoteId) as QuoteItemRow[];
}

export function quoteTotal(quoteId: string): number {
  const items = itemsForQuote(quoteId);
  return items.reduce((t, it) => t + it.qty * it.price, 0);
}

export function createQuote(input: {
  clientEmail: string;
  clientName: string;
  title: string;
  items: { desc: string; qty: number; price: number }[];
}): QuoteRow {
  const row: QuoteRow = {
    id: uid("q"),
    client_email: input.clientEmail,
    client_name: input.clientName,
    title: input.title,
    date: new Date().toISOString().slice(0, 10),
    status: "sent",
    created_at: Date.now(),
  };
  db.prepare(
    `INSERT INTO quotes (id, client_email, client_name, title, date, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(row.id, row.client_email, row.client_name, row.title, row.date, row.status, row.created_at);
  input.items.forEach((it, idx) => {
    db.prepare(
      `INSERT INTO quote_items (id, quote_id, description, qty, price, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(uid("qi"), row.id, it.desc, it.qty, it.price, idx);
  });
  return row;
}

export function setQuoteStatus(id: string, status: QuoteStatus) {
  db.prepare("UPDATE quotes SET status = ? WHERE id = ?").run(status, id);
}
