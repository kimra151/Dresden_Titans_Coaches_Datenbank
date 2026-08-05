"use client";

import { X, Printer } from "lucide-react";

interface PrintItem {
  id: string;
  timeFrom: string;
  timeTo: string;
  duration: number;
  drill?: {
    title: string;
    category?: string;
    execution?: string[] | null;  // <--- | null HINZUFÜGEN
    keyPoints?: string[] | null;  // <--- | null HINZUFÜGEN
    objective?: string;
  } | null;
  customTitle?: string;
  customSetup?: string;
  customCues?: string;
}

interface PlanPrintViewProps {
  plan: {
    title: string;
    team?: string;
    date?: string;
    playerCount?: string;
    courtCount?: string;
    duration?: string;
    theme?: string;
    items: PrintItem[];
  };
  onClose: () => void;
}

export function PlanPrintView({ plan, onClose }: PlanPrintViewProps) {
  const handlePrint = () => {
    window.print();
  };

  const totalMinutes = plan.items.reduce((acc, item) => acc + item.duration, 0);

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center p-4 sm:p-8 overflow-y-auto bg-[#0B1F3A]/60">
      {/* Controls */}
      <div className="fixed top-4 right-4 flex items-center gap-2 z-[80] print:hidden">
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 px-4 py-2.5 bg-white text-[#0B1F3A] rounded-xl font-bold text-[13px] shadow-lg hover:bg-slate-50 transition-all"
        >
          <Printer size={16} /> Drucken
        </button>
        <button
          onClick={onClose}
          className="w-10 h-10 flex items-center justify-center bg-white text-slate-500 rounded-xl shadow-lg hover:text-[#0B1F3A] transition-all"
        >
          <X size={18} />
        </button>
      </div>

      {/* Print Content – Exakt wie PDF */}
      <div className="bg-white w-full max-w-[210mm] min-h-[297mm] shadow-2xl print:shadow-none print:w-full print:max-w-none">
        {/* Header */}
        <div className="p-8 pb-4 border-b-2 border-[#0B1F3A]">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-[#0B1F3A] uppercase tracking-tight">
                {plan.title || "Trainingsplan"}
              </h1>
              {plan.theme && (
                <p className="text-[14px] text-[#1E5AA8] font-semibold mt-1">{plan.theme}</p>
              )}
            </div>
            <div className="text-right text-[12px] text-slate-500 space-y-0.5">
              {plan.date && <p>{new Date(plan.date).toLocaleDateString("de-DE")}</p>}
            </div>
          </div>

          {/* Meta Grid */}
          <div className="grid grid-cols-4 gap-4 text-[12px]">
            <div>
              <span className="font-bold text-slate-400 uppercase text-[10px] tracking-wider">Team</span>
              <p className="font-semibold text-[#0B1F3A]">{plan.team || "–"}</p>
            </div>
            <div>
              <span className="font-bold text-slate-400 uppercase text-[10px] tracking-wider">Spieler</span>
              <p className="font-semibold text-[#0B1F3A]">{plan.playerCount || "–"}</p>
            </div>
            <div>
              <span className="font-bold text-slate-400 uppercase text-[10px] tracking-wider">Felder</span>
              <p className="font-semibold text-[#0B1F3A]">{plan.courtCount || "–"}</p>
            </div>
            <div>
              <span className="font-bold text-slate-400 uppercase text-[10px] tracking-wider">Zeit</span>
              <p className="font-semibold text-[#0B1F3A]">{plan.duration || `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}min`}</p>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="p-8 pt-4">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b-2 border-[#0B1F3A]">
                <th className="text-left py-2 pr-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest w-[90px]">
                  Zeit
                </th>
                <th className="text-left py-2 pr-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest w-[35%]">
                  Spiel / Drill / Was
                </th>
                <th className="text-left py-2 pr-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest w-[30%]">
                  Aufbau / FHI / Wie
                </th>
                <th className="text-left py-2 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                  Cues, TPs / Wofür
                </th>
              </tr>
            </thead>
            <tbody>
              {plan.items.map((item, idx) => {
                const title = item.drill?.title || item.customTitle || "Unbenannt";
                const setup = item.customSetup || item.drill?.execution?.join("") || "";
                const cues = item.customCues || item.drill?.keyPoints?.join("") || item.drill?.objective || "";
                const category = item.drill?.category;

                return (
                  <tr
                    key={item.id}
                    className={`border-b border-slate-200 ${idx % 2 === 0 ? "bg-white" : "bg-slate-50/50"}`}
                  >
                    {/* Zeit */}
                    <td className="py-3 pr-4 align-top">
                      <div className="text-[13px] font-bold text-[#0B1F3A]">
                        <span className="text-[#1E5AA8]">{item.timeFrom}</span>
                        <span className="text-slate-300 mx-1">–</span>
                        <span>{item.timeTo}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                        {item.duration} Min
                      </div>
                    </td>

                    {/* Was */}
                    <td className="py-3 pr-4 align-top">
                      <p className="text-[13px] font-bold text-[#0B1F3A] leading-snug">{title}</p>
                      {category && (
                        <p className="text-[9px] font-bold text-[#1E5AA8] uppercase tracking-widest mt-1">
                          {category}
                        </p>
                      )}
                    </td>

                    {/* Wie */}
                    <td className="py-3 pr-4 align-top">
                      <p className="text-[12px] text-slate-700 leading-relaxed whitespace-pre-line">
                        {setup}
                      </p>
                    </td>

                    {/* Wofür */}
                    <td className="py-3 align-top">
                      <p className="text-[12px] text-slate-700 leading-relaxed whitespace-pre-line">
                        {cues}
                      </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {plan.items.length === 0 && (
            <div className="py-16 text-center text-slate-400 text-[14px]">
              Keine Übungen im Plan
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-8 py-4 border-t border-slate-200 text-[10px] text-slate-400 text-center">
          Erstellt mit Basketball Coach OS • {new Date().toLocaleDateString("de-DE")}
        </div>
      </div>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          div[class*="max-w-[210mm]"],
          div[class*="max-w-[210mm]"] * {
            visibility: visible;
          }
          div[class*="max-w-[210mm]"] {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
          }
        }
      `}</style>
    </div>
  );
}
