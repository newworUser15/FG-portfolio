"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction, type AuthState } from "@/lib/actions/auth";

export default function RegisterForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(registerAction, null);

  return (
    <>
      <h1 className="m-0 mb-1.5 text-[2rem] font-light tracking-[-0.02em]">Créer un compte</h1>
      <p className="mb-[30px] text-[14px] text-muted">Inscrivez-vous pour voir les galeries partagées avec vous.</p>
      <form action={formAction}>
        <label className="mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted">Nom complet</label>
        <input type="text" name="name" required maxLength={100} autoComplete="name" placeholder="Votre nom" className="fgs-input mb-4" />
        <label className="mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted">E-mail</label>
        <input type="email" name="email" required autoComplete="email" placeholder="vous@email.com" className="fgs-input mb-4" />
        <label className="mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted">Mot de passe</label>
        <input type="password" name="password" required minLength={8} autoComplete="new-password" placeholder="8 caractères minimum" className="fgs-input mb-4" />
        <label className="mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted">Confirmer le mot de passe</label>
        <input type="password" name="confirm" required minLength={8} autoComplete="new-password" placeholder="••••••••" className="fgs-input mb-2" />
        {state?.error && <div className="my-1.5 text-[13px] text-danger">{state.error}</div>}
        <button type="submit" disabled={pending} className="fgs-btn-primary mt-2.5">
          Créer le compte
        </button>
      </form>
      <p className="mt-[26px] text-[14px] text-muted-2">
        Vous avez déjà un compte ?{" "}
        <Link href="/login" className="border-b border-rust text-rust">Se connecter</Link>
      </p>
    </>
  );
}
