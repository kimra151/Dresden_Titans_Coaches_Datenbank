"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Copy, Loader2 } from "lucide-react";
import { duplicatePracticePlan } from "@/features/practice-plans/actions/practice-plans";
import { addDays } from "@/features/practice-plans/training-plan";
import { FIELD, ICON_BUTTON, OFFLINE, PRIMARY, SECONDARY } from "./styles";

interface DuplicatePlanButtonProps {
  plan: { id: string; title: string; date: string | null };
  isIconOnly?: boolean;
  /** Läuft vor dem Kopieren. Bei false bleibt es beim Original, den Grund zeigt der Aufrufer. */
  onBefore?: () => Promise<boolean>;
}

/** Kopiert den gespeicherten Plan auf einen anderen Tag und öffnet die Kopie */
export function DuplicatePlanButton({ plan, isIconOnly = false, onBefore }: DuplicatePlanButtonProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isCopying, startCopying] = useTransition();
  const [error, setError] = useState("");

  function duplicate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const date = String(new FormData(event.currentTarget).get("date"));
    setError("");
    startCopying(async () => {
      if (onBefore && !(await onBefore())) {
        dialogRef.current?.close();
        return;
      }
      const result = await duplicatePracticePlan(plan.id, date).catch(() => OFFLINE);
      if (result.success) router.push(`/practice-plans/${result.planId}`);
      else setError(result.error);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-label={isIconOnly ? `${plan.title} duplizieren` : undefined}
        title={isIconOnly ? "Duplizieren" : undefined}
        className={isIconOnly ? ICON_BUTTON : SECONDARY}
      >
        <Copy size={16} aria-hidden /> {!isIconOnly && "Duplizieren"}
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Trainingsplan duplizieren"
        onClose={() => setError("")}
        className="sheet p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:max-w-sm md:shadow-lg"
      >
        <form onSubmit={duplicate} className="space-y-4">
          <h2 className="break-words font-montserrat text-xl font-bold">„{plan.title}“ duplizieren</h2>
          <label className="block text-xs font-bold text-slate">
            Datum der Kopie (optional)
            {/* Meist wiederholt sich ein Training in der Woche darauf */}
            <input
              key={plan.date}
              type="date"
              name="date"
              defaultValue={plan.date ? addDays(plan.date, 7) : ""}
              className={`mt-1 ${FIELD}`}
            />
          </label>
          {error && (
            <p role="alert" className="text-sm font-semibold text-red-700">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => dialogRef.current?.close()} className={`${SECONDARY} min-h-11`}>
              Abbrechen
            </button>
            <button type="submit" disabled={isCopying} className={`${PRIMARY} min-h-11`}>
              {isCopying && <Loader2 size={16} className="animate-spin" aria-hidden />}
              Kopie anlegen
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
