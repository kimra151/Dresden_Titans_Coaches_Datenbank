"use client";

import { useRouter } from "next/navigation";

export function EmptyState() {
  const router = useRouter();

  return (
    <div className="py-20 flex flex-col items-center justify-center text-center bg-white rounded-3xl border border-slate-200">
      <p className="text-lg font-bold text-[#0B1F3A] mb-2">Keine Drills gefunden</p>
      <p className="text-slate-500 text-sm mb-6">Für deine aktuellen Filterkriterien gibt es keine Übungen.</p>
      <button
        type="button"
        onClick={() => router.push("?", { scroll: false })}
        className="px-6 py-2.5 bg-[#EEF3F8] text-[#1E5AA8] font-bold rounded-xl hover:bg-[#1E5AA8] hover:text-white transition-all"
      >
        Filter zurücksetzen
      </button>
    </div>
  );
}
