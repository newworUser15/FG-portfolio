"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { loginAction, type AuthState } from "@/lib/actions/auth";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(loginAction, null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <>
      <h1 className="m-0 mb-1.5 text-[2rem] font-light tracking-[-0.02em]">Connexion client</h1>
      <p className="mb-[30px] text-[14px] text-muted">Accédez à vos galeries privées.</p>
      <form action={formAction}>
        <label className="mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted">E-mail</label>
        <input
          type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="vous@email.com" className="fgs-input mb-4"
        />
        <label className="mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted">Mot de passe</label>
        <input
          type="password" name="password" value={password} onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••" className="fgs-input mb-2"
        />
        {state?.error && <div className="my-1.5 text-[13px] text-danger">{state.error}</div>}
        <button type="submit" disabled={pending} className="fgs-btn-primary mt-2.5">
          Se connecter
        </button>
      </form>
      <div className="mt-6 border-t border-border pt-[22px]">
        <p className="mb-3 text-[11px] tracking-[0.14em] uppercase text-muted">Comptes de démonstration</p>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => { setEmail("client@demo.com"); setPassword("demo"); }}
            className="min-w-[120px] flex-1 border border-border-2 bg-surface p-[11px] text-[12px] tracking-[0.02em] hover:border-paper"
          >
            Client · Sofia
          </button>
          <button
            type="button"
            onClick={() => { setEmail("admin@studio.com"); setPassword("admin"); }}
            className="min-w-[120px] flex-1 border border-border-2 bg-surface p-[11px] text-[12px] tracking-[0.02em] hover:border-paper"
          >
            Admin · Florian
          </button>
        </div>
      </div>
      <p className="mt-[26px] text-[14px] text-muted-2">
        Nouveau client ?{" "}
        <Link href="/register" className="border-b border-rust text-rust">Créer un compte</Link>
      </p>
    </>
  );
}
