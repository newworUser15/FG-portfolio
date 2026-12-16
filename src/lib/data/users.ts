import bcrypt from "bcryptjs";
import { query, queryOne, exec, uid } from "../db";

export type Role = "admin" | "client";

export type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: Role;
  created_at: number;
};

export async function findUserByEmail(email: string): Promise<UserRow | undefined> {
  return queryOne<UserRow>("SELECT * FROM users WHERE lower(email) = lower($1)", [email]);
}

export async function findUserById(id: string): Promise<UserRow | undefined> {
  return queryOne<UserRow>("SELECT * FROM users WHERE id = $1", [id]);
}

export async function listClients(): Promise<UserRow[]> {
  return query<UserRow>("SELECT * FROM users WHERE role = 'client' ORDER BY name");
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
  await exec(
    "INSERT INTO users (id, email, password_hash, name, role, created_at) VALUES ($1, $2, $3, $4, $5, $6)",
    [row.id, row.email, row.password_hash, row.name, row.role, row.created_at]
  );
  return row;
}

export async function updatePassword(userId: string, password: string): Promise<void> {
  const hash = await bcrypt.hash(password, 10);
  await exec("UPDATE users SET password_hash = $1 WHERE id = $2", [hash, userId]);
}

export async function verifyPassword(user: UserRow, password: string): Promise<boolean> {
  return bcrypt.compare(password, user.password_hash);
}
