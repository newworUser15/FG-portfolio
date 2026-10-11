"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type AuthState } from "@/lib/actions/auth";

export default function LoginForm({ next = "" }: { next?: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(loginAction, null);

  return (
    <>
      <h1 className="m-0 mb-1.5 text-[2rem] font-light tracking-[-0.02em]">Connexion client</h1>
      <p className="mb-[30px] text-[14px] text-muted">Accédez à vos galeries privées.</p>
      <form action={formAction}>
        <input type="hidden" name="next" value={next} />
        <label className="mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted">E-mail</label>
        <input
          type="email" name="email" required autoComplete="email"
          placeholder="vous@email.com" className="fgs-input mb-4"
        />
        <label className="mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted">Mot de passe</label>
        <input
          type="password" name="password" required autoComplete="current-password"
          placeholder="••••••••" className="fgs-input mb-2"
        />
        {state?.error && <div className="my-1.5 text-[13px] text-danger">{state.error}</div>}
        <button type="submit" disabled={pending} className="fgs-btn-primary mt-2.5">
          Se connecter
        </button>
      </form>
      <p className="mt-[26px] text-[14px] text-muted-2">
        Nouveau client ?{" "}
        <Link href="/register" className="border-b border-rust text-rust">Créer un compte</Link>
      </p>
    </>
  );
}
