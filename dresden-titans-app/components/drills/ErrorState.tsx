"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";

export function ErrorState({ message }: { message: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div
      role="alert"
      className="py-20 px-6 flex flex-col items-center justify-center text-center bg-white rounded-3xl border border-red-200"
    >
      <AlertCircle size={40} className="text-red-500 mb-4" aria-hidden />
      <h2 className="text-lg font-bold text-navy mb-2">Fehler beim Laden</h2>
      <p className="text-slate text-sm mb-6 max-w-md">{message}</p>
      <button
        type="button"
        // Holt nur die Serverdaten neu, die Seite selbst bleibt stehen
        onClick={() => startTransition(() => router.refresh())}
        disabled={isPending}
        className="px-6 py-2.5 bg-ice text-navy font-bold rounded-xl hover:bg-navy hover:text-white disabled:opacity-60 transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40"
      >
        {isPending ? "Lädt…" : "Erneut versuchen"}
      </button>
    </div>
  );
}
