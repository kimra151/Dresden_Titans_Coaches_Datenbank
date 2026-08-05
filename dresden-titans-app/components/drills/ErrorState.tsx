"use client";

import { AlertCircle } from "lucide-react";

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="py-20 flex flex-col items-center justify-center text-center bg-white rounded-3xl border border-red-200">
      <AlertCircle size={40} className="text-red-500 mb-4" />
      <p className="text-lg font-bold text-[#0B1F3A] mb-2">Fehler beim Laden</p>
      <p className="text-slate-500 text-sm mb-6 max-w-md">{message}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="px-6 py-2.5 bg-[#EEF3F8] text-[#1E5AA8] font-bold rounded-xl hover:bg-[#1E5AA8] hover:text-white transition-all"
      >
        Seite neu laden
      </button>
    </div>
  );
}
