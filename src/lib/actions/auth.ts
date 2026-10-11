"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createUser, findUserByEmail, verifyPassword } from "../data/users";
import { countRecentFailures, recordFailure, clearFailures } from "../data/login-attempts";
import { signSession, SESSION_COOKIE, SESSION_MAX_AGE } from "../auth/session";

export type AuthState = { error: string } | null;

const MAX_FAILURES = 5; // essais ratés autorisés…
const LOCK_MINUTES = 15; // …par tranche de 15 minutes et par e-mail
const MIN_PASSWORD_LENGTH = 8;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function setSessionCookie(user: { id: string; email: string; name: string; role: "admin" | "client" }) {
  const token = await signSession({ sub: user.id, email: user.email, name: user.name, role: user.role });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

// N'accepte qu'un chemin interne ("/client", "/admin/…") pour éviter les
// redirections vers un site externe.
function safeNext(next: string, role: "admin" | "client"): string {
  const fallback = role === "admin" ? "/admin" : "/client";
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (next.startsWith("/admin") && role !== "admin") return fallback;
  return next;
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const next = String(formData.get("next") || "");

  if (!email || !password) {
    return { error: "Merci de saisir votre e-mail et votre mot de passe." };
  }

  if ((await countRecentFailures(email, LOCK_MINUTES)) >= MAX_FAILURES) {
    return { error: `Trop de tentatives. Réessayez dans ${LOCK_MINUTES} minutes.` };
  }

  const user = await findUserByEmail(email);
  if (!user || !(await verifyPassword(user, password))) {
    await recordFailure(email);
    return { error: "E-mail ou mot de passe incorrect." };
  }

  await clearFailures(email);
  await setSessionCookie(user);
  redirect(safeNext(next, user.role));
}

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") || "").trim().slice(0, 100);
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");

  if (!name || !email || !password) {
    return { error: "Merci de remplir tous les champs." };
  }
  if (!EMAIL_RE.test(email) || email.length > 200) {
    return { error: "Adresse e-mail invalide." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.` };
  }
  if (password !== confirm) {
    return { error: "Les mots de passe ne correspondent pas." };
  }
  if (await findUserByEmail(email)) {
    return { error: "Un compte avec cet e-mail existe déjà." };
  }

  const user = await createUser({ email, password, name, role: "client" });
  await setSessionCookie(user);
  redirect("/client");
}

export async function logoutAction() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/");
}
