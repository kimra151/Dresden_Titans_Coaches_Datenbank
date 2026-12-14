"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Calendar, Clock, FileText, Trash2 } from "lucide-react";
import { deletePracticePlan, type PlanSummary } from "@/lib/actions/practice-plans";
import { formatDay, formatMinutes } from "@/lib/training-plan";
import { DuplicatePlanButton } from "./DuplicatePlanButton";
import { FOCUS_RING, ICON_BUTTON, OFFLINE, PRIMARY } from "./styles";

export function PracticePlanList({ plans }: { plans: PlanSummary[] }) {
  const [isDeleting, startDeleting] = useTransition();
  const [error, setError] = useState("");

  function remove({ id, title }: PlanSummary) {
    if (!confirm(`Trainingsplan „${title}“ wirklich löschen?`)) return;
    setError("");
    startDeleting(async () => {
      const result = await deletePracticePlan(id).catch(() => OFFLINE);
      if (!result.success) setError(result.error);
    });
  }

  if (plans.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-neutral/60 bg-white px-6 py-20 text-center">
        <FileText size={40} className="mb-4 text-neutral" aria-hidden />
        <h2 className="mb-2 text-lg font-bold">Noch keine Trainingspläne</h2>
        <p className="mb-6 max-w-md text-sm text-slate">
          Lege einen Plan an oder öffne eine Playlist und wähle „Als Trainingsplan verwenden“.
        </p>
        <Link href="/practice-plans/new" className={PRIMARY}>
          Ersten Plan erstellen
        </Link>
      </div>
    );
  }

  return (
    <>
      {error && (
        <p role="alert" className="mb-4 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => (
          <li key={plan.id} className="flex flex-col rounded-2xl border border-neutral/60 bg-white transition-colors hover:border-primary/50">
            <Link href={`/practice-plans/${plan.id}`} className={`flex-1 rounded-2xl p-5 ${FOCUS_RING}`}>
              <h2 className="break-words text-[17px] font-bold leading-tight">{plan.title}</h2>
              <p className="mt-1 line-clamp-1 text-[13px] text-slate">{[plan.team, plan.theme].filter(Boolean).join(" · ")}</p>
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={13} aria-hidden />
                  {plan.date ? `${formatDay(plan.date)}, ${plan.startTime}` : "Ohne Datum"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={13} aria-hidden />
                  {formatMinutes(plan.minutes)}
                </span>
                <span>
                  {plan.itemCount} {plan.itemCount === 1 ? "Übung" : "Übungen"}
                </span>
              </p>
            </Link>
            <div className="flex justify-end gap-1 border-t border-neutral/40 px-3 py-1.5">
              <DuplicatePlanButton plan={plan} isIconOnly />
              <button
                type="button"
                onClick={() => remove(plan)}
                disabled={isDeleting}
                aria-label={`${plan.title} löschen`}
                title="Löschen"
                className={ICON_BUTTON}
              >
                <Trash2 size={16} aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
