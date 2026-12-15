"use client";

import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";

export const OFFLINE = "Keine Verbindung. Bitte versuche es noch einmal.";

interface FormDialogProps {
  title: string;
  submitLabel: string;
  /** Bei einem Fehler bleibt der Dialog samt Eingaben offen */
  onSubmit: (data: FormData) => Promise<{ success: true } | { success: false; error: string }>;
  /** Der Dialog ist zu, jetzt aus dem Baum nehmen */
  onClosed: () => void;
  children: ReactNode;
}

/** Kleines Formular im nativen <dialog>: Fokus, ESC und aria-modal übernimmt der Browser */
export function FormDialog({ title, submitLabel, onSubmit, onClosed, children }: FormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => dialogRef.current?.showModal(), []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClosed}
      className="sheet p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:max-w-md md:p-6 md:shadow-2xl"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (isPending) return;
          const data = new FormData(event.currentTarget);
          startTransition(async () => {
            const result = await onSubmit(data).catch(() => ({ success: false as const, error: OFFLINE }));
            if (result.success) dialogRef.current?.close();
            else setError(result.error);
          });
        }}
      >
        <h2 id={titleId} className="mb-4 break-words text-lg font-bold">
          {title}
        </h2>
        <div className="flex flex-col gap-4">{children}</div>
        <p role="alert" className="mt-3 text-sm font-semibold text-red-700 empty:hidden">
          {error}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 rounded-xl border border-neutral px-4 py-2.5 text-sm font-bold text-slate outline-none hover:bg-ice focus-visible:ring-[3px] focus-visible:ring-primary/40"
          >
            Abbrechen
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="min-h-11 rounded-xl bg-navy px-4 py-2.5 text-sm font-bold text-white outline-none hover:bg-primary focus-visible:ring-[3px] focus-visible:ring-primary/40 disabled:opacity-60"
          >
            {isPending ? "Speichert…" : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
