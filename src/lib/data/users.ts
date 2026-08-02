import bcrypt from "bcryptjs";
import { db, uid } from "../db";

export type Role = "admin" | "client";

export type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: Role;
  created_at: number;
};

export function findUserByEmail(email: string): UserRow | undefined {
  const row = db
    .prepare("SELECT * FROM users WHERE lower(email) = lower(?)")
    .get(email) as UserRow | undefined;
  return row;
}

export function findUserById(id: string): UserRow | undefined {
  return db.prepare("SELECT * FROM users WHERE id = ?").get(id) as
    | UserRow
    | undefined;
}

export function listClients(): UserRow[] {
  return db
    .prepare("SELECT * FROM users WHERE role = 'client' ORDER BY name")
    .all() as UserRow[];
}

export async function createUser(input: {
  email: string;
  password: string;
  name: string;
  role: Role;
}): Promise<UserRow> {
  const hash = await bcrypt.hash(input.password, 10);
  const row: UserRow = {
    id: uid("u"),
    email: input.email.trim().toLowerCase(),
    password_hash: hash,
    name: input.name.trim(),
    role: input.role,
    created_at: Date.now(),
  };
  db.prepare(
    "INSERT INTO users (id, email, password_hash, name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(row.id, row.email, row.password_hash, row.name, row.role, row.created_at);
  return row;
}

export async function verifyPassword(
  user: UserRow,
  password: string
): Promise<boolean> {
  return bcrypt.compare(password, user.password_hash);
}
