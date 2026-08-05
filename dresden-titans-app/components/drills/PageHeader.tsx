import { Clock } from "lucide-react";

export function PageHeader() {
  return (
    <div className="mb-8 mt-2">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-12 h-12 rounded-2xl bg-[#1E5AA8]/10 flex items-center justify-center text-[#1E5AA8] shadow-sm">
          <Clock size={24} strokeWidth={2.5} />
        </div>
        <h1 className="font-montserrat font-bold text-3xl text-[#0B1F3A] uppercase tracking-tight">
          Drills & Games Vault
        </h1>
      </div>
      <p className="text-slate-500 text-[15px] ml-16 max-w-2xl leading-relaxed">
        Strukturierte Übungen, Small-Sided Games und Trainingsprinzipien für deine Einheiten.
      </p>
    </div>
  );
}
