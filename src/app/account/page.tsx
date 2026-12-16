import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import ChangePasswordForm from "@/components/auth/ChangePasswordForm";

export default async function AccountPage() {
  const user = await getSession();
  if (!user) redirect("/login?next=/account");
  const back = user.role === "admin" ? { href: "/admin", label: "← Admin" } : { href: "/client", label: "← Espace client" };

  return (
    <main className="mx-auto w-full max-w-[420px] px-[clamp(20px,6vw,24px)] py-[clamp(32px,7vh,70px)]">
      <Link href={back.href} className="text-[11px] tracking-[0.16em] uppercase text-muted hover:text-paper">{back.label}</Link>
      <h1 className="m-0 mt-5 mb-1.5 text-[2rem] font-light tracking-[-0.02em]">Mon compte</h1>
      <p className="mb-[30px] text-[14px] text-muted">
        {user.name} · {user.email}
      </p>
      <h2 className="m-0 mb-4 text-[12px] font-normal tracking-[0.22em] uppercase">Changer le mot de passe</h2>
      <ChangePasswordForm email={user.email} />
    </main>
  );
}
