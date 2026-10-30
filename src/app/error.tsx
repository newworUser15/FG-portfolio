"use client";

// Page affichée quand une page plante côté serveur (base injoignable, etc.).
// Pour connaître la cause exacte : ouvrir /api/health ou les logs Vercel.
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-[520px] flex-col justify-center px-6 py-16">
      <p className="mb-3 text-[11px] tracking-[0.28em] uppercase text-muted">Florian Gitton</p>
      <h1 className="m-0 mb-3 text-[clamp(1.6rem,5vw,2.2rem)] font-light tracking-[-0.02em]">
        Le site est momentanément indisponible
      </h1>
      <p className="mb-6 text-[15px] font-light text-muted-2">
        Merci de réessayer dans quelques instants.
      </p>
      <button onClick={reset} className="fgs-btn-primary w-auto self-start px-6 py-3">
        Réessayer
      </button>
    </main>
  );
}
