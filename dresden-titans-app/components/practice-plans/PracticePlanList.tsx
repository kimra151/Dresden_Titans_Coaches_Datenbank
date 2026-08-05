"use client";

import { use } from "react";
import Link from "next/link";
import { FileText, Clock, Trash2, Calendar, Users } from "lucide-react";
import { deletePracticePlan } from "@/lib/actions/practice-plans";
import { useRouter } from "next/navigation";
import type { getPracticePlans } from "@/lib/actions/practice-plans";

interface PracticePlanListProps {
  data: ReturnType<typeof getPracticePlans>;
}

export function PracticePlanList({ data }: PracticePlanListProps) {
  const router = useRouter();
  const result = use(data);

  if (!result.success) {
    return (
      <div className="py-20 text-center text-slate-500">
        Fehler beim Laden der Trainingspläne.
      </div>
    );
  }

  const plans = result.plans;

  if (plans.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center bg-white rounded-3xl border border-slate-200">
        <FileText size={48} className="text-slate-200 mb-4" />
        <p className="text-lg font-bold text-[#0B1F3A] mb-2">Noch keine Trainingspläne</p>
        <p className="text-slate-500 text-sm mb-6 max-w-md">
          Erstelle deinen ersten Trainingsplan aus einer Playlist.
        </p>
        <Link
          href="/player-dev/practice-plans/new"
          className="px-6 py-2.5 bg-[#1E5AA8] text-white font-bold rounded-xl hover:bg-[#0B1F3A] transition-all"
        >
          Ersten Plan erstellen
        </Link>
      </div>
    );
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Trainingsplan wirklich löschen?")) return;
    await deletePracticePlan(id);
    router.refresh();
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {plans.map((plan) => (
        <div
          key={plan.id}
          className="group bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-lg hover:border-[#1E5AA8]/30 transition-all duration-300 overflow-hidden"
        >
          <Link href={`/player-dev/practice-plans/${plan.id}`} className="block p-6">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-[#EEF3F8] flex items-center justify-center text-[#1E5AA8]">
                <FileText size={20} />
              </div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                {plan._count.items} {plan._count.items === 1 ? "Item" : "Items"}
              </span>
            </div>

            <h3 className="font-bold text-[18px] text-[#0B1F3A] leading-tight mb-2 group-hover:text-[#1E5AA8] transition-colors">
              {plan.title}
            </h3>

            {plan.theme && (
              <p className="text-[13px] text-slate-500 mb-3 line-clamp-1">{plan.theme}</p>
            )}

            <div className="flex items-center gap-3 text-[12px] font-medium text-slate-400">
              {plan.date && (
                <span className="flex items-center gap-1">
                  <Calendar size={12} />
                  {new Date(plan.date).toLocaleDateString("de-DE")}
                </span>
              )}
              {plan.playerCount && (
                <span className="flex items-center gap-1">
                  <Users size={12} /> {plan.playerCount}
                </span>
              )}
              {plan.duration && (
                <span className="flex items-center gap-1">
                  <Clock size={12} /> {plan.duration}
                </span>
              )}
            </div>
          </Link>

          <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              {new Date(plan.updatedAt).toLocaleDateString("de-DE")}
            </span>
            <button
              onClick={() => handleDelete(plan.id)}
              className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
