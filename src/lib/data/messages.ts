import { query, queryOne, exec, uid } from "../db";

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

export async function listThreads(): Promise<ThreadRow[]> {
  return query<ThreadRow>("SELECT * FROM message_threads ORDER BY created_at DESC");
}

export async function threadFor(email: string): Promise<ThreadRow | undefined> {
  return queryOne<ThreadRow>(
    "SELECT * FROM message_threads WHERE lower(client_email) = lower($1)",
    [email]
  );
}

export async function getThread(id: string): Promise<ThreadRow | undefined> {
  return queryOne<ThreadRow>("SELECT * FROM message_threads WHERE id = $1", [id]);
}

export async function ensureThread(email: string, name: string): Promise<ThreadRow> {
  const existing = await threadFor(email);
  if (existing) return existing;
  const row: ThreadRow = {
    id: uid("t"),
    client_email: email,
    client_name: name,
    created_at: Date.now(),
  };
  await exec(
    "INSERT INTO message_threads (id, client_email, client_name, created_at) VALUES ($1, $2, $3, $4)",
    [row.id, row.client_email, row.client_name, row.created_at]
  );
  return row;
}

export async function messagesForThread(threadId: string): Promise<MessageRow[]> {
  return query<MessageRow>("SELECT * FROM messages WHERE thread_id = $1 ORDER BY ts ASC", [threadId]);
}

export async function lastMessage(threadId: string): Promise<MessageRow | undefined> {
  return queryOne<MessageRow>(
    "SELECT * FROM messages WHERE thread_id = $1 ORDER BY ts DESC LIMIT 1",
    [threadId]
  );
}

export async function addMessage(input: {
  threadId: string;
  from: "client" | "admin";
  text: string;
}): Promise<MessageRow> {
  const row: MessageRow = {
    id: uid("m"),
    thread_id: input.threadId,
    from_role: input.from,
    text: input.text,
    ts: Date.now(),
  };
  await exec(
    "INSERT INTO messages (id, thread_id, from_role, text, ts) VALUES ($1, $2, $3, $4, $5)",
    [row.id, row.thread_id, row.from_role, row.text, row.ts]
  );
  return row;
}
