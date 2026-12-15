"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

interface DrillDialogProps {
  /** Name des Dialogs für Screenreader */
  label: string;
  /** Links in der Kopfzeile, neben dem Schließen-Knopf */
  header?: ReactNode;
  children: ReactNode;
}

/**
 * Dialog, der an der Adresse hängt: Schließen heißt zurück.
 * Natives <dialog>: Focus-Trap, ESC, aria-modal und die Rückgabe des Fokus übernimmt der
 * Browser. Die Seite dahinter hält globals.css fest (html:has(dialog:modal)).
 */
export function DrillDialog({ label, header, children }: DrillDialogProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);

  // Layout-Effekt: Beim Verlassen über die Zurück-Taste muss close() laufen, solange der
  // Dialog noch im Dokument steht, sonst kehrt der Fokus nicht zur Karte zurück.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function handleClose() {
    // Nur wenn dieser Dialog wirklich zu ist: React reicht auch das close-Event eines
    // inneren Dialogs hierher durch, und der Aufräumer oben löst ebenfalls eines aus.
    if (dialogRef.current?.open !== false) return;

    // canGoBack zählt nur Einträge dieser App, history.length auch fremde Seiten davor
    const { navigation } = window as Window & { navigation?: { canGoBack: boolean } };
    if (navigation?.canGoBack ?? window.history.length > 1) router.back();
    else router.push("/drills");
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      onClose={handleClose}
      // Nur schließen, wenn der Klick auf dem Hintergrund auch begonnen hat. Wer Text
      // markiert und die Maus erst draußen loslässt, will nicht schließen.
      onMouseDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (pressedBackdrop.current && event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="dialog-full md:h-[90dvh] md:w-[calc(100%-3rem)] md:max-w-6xl md:bg-slate-50 md:shadow-2xl"
    >
      {/* Füllt den Dialog ganz aus, ein direkter Treffer oben ist also der Hintergrund */}
      <div className="flex h-full flex-col pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:p-0">
        <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-neutral/60 bg-white pb-2 pl-5 pr-3 pt-[calc(0.5rem+env(safe-area-inset-top))] md:pl-6 md:pt-2">
          <div className="flex flex-wrap items-center gap-2">{header}</div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Schließen"
            className="flex h-11 w-11 items-center justify-center rounded-full text-slate outline-none transition-colors hover:bg-ice hover:text-navy focus-visible:ring-[3px] focus-visible:ring-primary/40"
          >
            <X size={20} aria-hidden />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
