"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePasswordAction, type ChangePasswordState } from "@/lib/actions/account";

const label = "mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted";

export default function ChangePasswordForm({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState<ChangePasswordState, FormData>(changePasswordAction, null);
  const formRef = useRef<HTMLFormElement>(null);

  // Vide les champs après un changement réussi.
  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction}>
      {/* Aide les gestionnaires de mots de passe à associer le bon compte. */}
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
      <label className={label} htmlFor="current">Mot de passe actuel</label>
      <input id="current" type="password" name="current" required autoComplete="current-password" className="fgs-input mb-4" />
      <label className={label} htmlFor="password">Nouveau mot de passe</label>
      <input id="password" type="password" name="password" required minLength={8} autoComplete="new-password" placeholder="8 caractères minimum" className="fgs-input mb-4" />
      <label className={label} htmlFor="confirm">Confirmer le nouveau mot de passe</label>
      <input id="confirm" type="password" name="confirm" required minLength={8} autoComplete="new-password" className="fgs-input mb-2" />
      {state?.error && <div role="alert" className="my-1.5 text-[13px] text-danger">{state.error}</div>}
      {state?.success && <div role="status" className="my-1.5 text-[13px] text-success">{state.success}</div>}
      <button type="submit" disabled={pending} className="fgs-btn-primary mt-2.5">
        {pending ? "Enregistrement…" : "Changer le mot de passe"}
      </button>
    </form>
  );
}
