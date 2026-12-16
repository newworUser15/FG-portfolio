"use server";

import { requireUser } from "../auth/server";
import { findUserById, updatePassword, verifyPassword } from "../data/users";
import { countRecentFailures, recordFailure, clearFailures } from "../data/login-attempts";

export type ChangePasswordState = { error?: string; success?: string } | null;

const MIN_PASSWORD_LENGTH = 8;
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

/** Changer son propre mot de passe (admin ou client), en confirmant l'actuel. */
export async function changePasswordAction(
  _prev: ChangePasswordState,
  formData: FormData
): Promise<ChangePasswordState> {
  const session = await requireUser();
  const current = String(formData.get("current") || "");
  const next = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");

  if (!current || !next || !confirm) return { error: "Merci de remplir les trois champs." };
  if (next.length < MIN_PASSWORD_LENGTH) {
    return { error: `Le nouveau mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.` };
  }
  if (next.length > 200) return { error: "Mot de passe trop long." };
  if (next !== confirm) return { error: "Les deux nouveaux mots de passe ne correspondent pas." };
  if (next === current) return { error: "Le nouveau mot de passe doit être différent de l’actuel." };

  // Même limite d'essais que la connexion : protège contre quelqu'un qui
  // utiliserait une session restée ouverte pour deviner le mot de passe.
  const email = session.email.toLowerCase();
  if ((await countRecentFailures(email, LOCK_MINUTES)) >= MAX_FAILURES) {
    return { error: `Trop de tentatives. Réessayez dans ${LOCK_MINUTES} minutes.` };
  }

  const user = await findUserById(session.sub);
  if (!user) return { error: "Compte introuvable. Reconnectez-vous." };
  if (!(await verifyPassword(user, current))) {
    await recordFailure(email);
    return { error: "Mot de passe actuel incorrect." };
  }

  await updatePassword(user.id, next);
  await clearFailures(email);
  return { success: "Mot de passe modifié. Utilisez-le à votre prochaine connexion." };
}
