"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createUser, findUserByEmail, verifyPassword } from "../data/users";
import { signSession, SESSION_COOKIE, SESSION_MAX_AGE } from "../auth/session";

export type AuthState = { error: string } | null;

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

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");

  const user = await findUserByEmail(email);
  if (!user || !(await verifyPassword(user, password))) {
    return { error: "E-mail ou mot de passe incorrect." };
  }

  await setSessionCookie(user);
  redirect(user.role === "admin" ? "/admin" : "/client");
}

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");

  if (!name || !email || !password) {
    return { error: "Merci de remplir tous les champs." };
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
