"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Calendar, Clock, Trash2 } from "lucide-react";
import { deletePracticePlan, type PlanSummary } from "@/features/practice-plans/actions/practice-plans";
import { formatDay, formatMinutes } from "@/features/practice-plans/training-plan";
import { EmptyState } from "@/features/drills/components/EmptyState";
import { DuplicatePlanButton } from "./DuplicatePlanButton";
import { FOCUS_RING, ICON_BUTTON, OFFLINE } from "./styles";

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
      <EmptyState
        title="Noch keine Trainingspläne"
        text="Lege einen Plan an oder öffne eine Playlist und wähle „Als Trainingsplan verwenden“."
        action={{ href: "/practice-plans/new", label: "Ersten Plan erstellen" }}
      />
    );
  }

  return (
    <>
      {error && (
        <p role="alert" className="mb-4 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      {/* Unter md eine randlose Liste mit Linien (AppShell hat dort p-4), ab md Karten, die man einzeln öffnet */}
      <ul className="-mx-4 bg-white md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:bg-transparent lg:grid-cols-3 2xl:grid-cols-4">
        {plans.map((plan) => (
          <li
            key={plan.id}
            className="flex items-center border-b border-neutral/60 bg-white pl-4 pr-1 transition-colors md:flex-col md:items-stretch md:rounded-2xl md:border md:p-0 md:hover:border-primary/50"
          >
            <Link href={`/practice-plans/${plan.id}`} className={`min-w-0 flex-1 rounded-lg py-3 md:w-full md:rounded-2xl md:p-5 ${FOCUS_RING}`}>
              <h2 className="break-words text-base font-bold leading-snug">{plan.title}</h2>
              <p className="mt-1 line-clamp-1 text-sm text-slate">{[plan.team, plan.theme].filter(Boolean).join(" · ")}</p>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums text-slate">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={14} aria-hidden />
                  {plan.date ? `${formatDay(plan.date)}, ${plan.startTime}` : "Ohne Datum"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} aria-hidden />
                  {formatMinutes(plan.minutes)}
                </span>
                <span>
                  {plan.itemCount} {plan.itemCount === 1 ? "Übung" : "Übungen"}
                </span>
              </p>
            </Link>
            <div className="flex shrink-0 md:w-full md:justify-end md:gap-1 md:border-t md:border-neutral/40 md:px-3 md:py-1.5">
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
