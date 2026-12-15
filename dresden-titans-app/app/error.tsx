"use client";

import { useEffect, useTransition } from "react";

/** Fängt unerwartete Fehler einer Seite ab, Menü und Kopfzeile bleiben stehen. Fehler im Root-Layout erreicht sie nicht. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const [isPending, startTransition] = useTransition();

  useEffect(() => console.error(error), [error]);

  return (
    <div role="alert" className="mx-auto max-w-md py-16 md:py-24">
      <h1 className="font-montserrat text-3xl font-bold text-navy [overflow-wrap:anywhere]">Seite nicht geladen</h1>
      <p className="mt-3 text-base text-slate">Beim Laden ist ein Fehler aufgetreten. Versuche es noch einmal.</p>
      <button
        type="button"
        onClick={() => startTransition(retry)}
        disabled={isPending}
        className="mt-6 min-h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white outline-none transition-colors hover:bg-navy focus-visible:ring-[3px] focus-visible:ring-primary/40 active:bg-navy disabled:opacity-60"
      >
        {isPending ? "Lädt…" : "Erneut versuchen"}
      </button>
    </div>
  );
}
