import { db, uid } from "../db";

export type ThreadRow = {
  id: string;
  client_email: string;
  client_name: string;
  created_at: number;
};

export type MessageRow = {
  id: string;
  thread_id: string;
  from_role: "client" | "admin";
  text: string;
  ts: number;
};

export function listThreads(): ThreadRow[] {
  return db
    .prepare("SELECT * FROM message_threads ORDER BY created_at DESC")
    .all() as ThreadRow[];
}

export function threadFor(email: string): ThreadRow | undefined {
  return db
    .prepare("SELECT * FROM message_threads WHERE lower(client_email) = lower(?)")
    .get(email) as ThreadRow | undefined;
}

export function getThread(id: string): ThreadRow | undefined {
  return db.prepare("SELECT * FROM message_threads WHERE id = ?").get(id) as
    | ThreadRow
    | undefined;
}

export function ensureThread(email: string, name: string): ThreadRow {
  const existing = threadFor(email);
  if (existing) return existing;
  const row: ThreadRow = {
    id: uid("t"),
    client_email: email,
    client_name: name,
    created_at: Date.now(),
  };
  db.prepare(
    "INSERT INTO message_threads (id, client_email, client_name, created_at) VALUES (?, ?, ?, ?)"
  ).run(row.id, row.client_email, row.client_name, row.created_at);
  return row;
}

export function messagesForThread(threadId: string): MessageRow[] {
  return db
    .prepare("SELECT * FROM messages WHERE thread_id = ? ORDER BY ts ASC")
    .all(threadId) as MessageRow[];
}

export function lastMessage(threadId: string): MessageRow | undefined {
  return db
    .prepare("SELECT * FROM messages WHERE thread_id = ? ORDER BY ts DESC LIMIT 1")
    .get(threadId) as MessageRow | undefined;
}

export function addMessage(input: {
  threadId: string;
  from: "client" | "admin";
  text: string;
}): MessageRow {
  const row: MessageRow = {
    id: uid("m"),
    thread_id: input.threadId,
    from_role: input.from,
    text: input.text,
    ts: Date.now(),
  };
  db.prepare(
    "INSERT INTO messages (id, thread_id, from_role, text, ts) VALUES (?, ?, ?, ?, ?)"
  ).run(row.id, row.thread_id, row.from_role, row.text, row.ts);
  return row;
}
