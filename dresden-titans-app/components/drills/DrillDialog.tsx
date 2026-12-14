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
      className="m-auto h-[90dvh] max-h-none w-[calc(100%-1.5rem)] max-w-6xl overflow-hidden rounded-3xl bg-slate-50 text-navy shadow-2xl backdrop:bg-navy/60 backdrop:backdrop-blur-sm sm:w-[calc(100%-3rem)]"
    >
      {/* Füllt den Dialog ganz aus, ein direkter Treffer oben ist also der Hintergrund */}
      <div className="flex h-full flex-col">
        <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-neutral/60 bg-white py-2 pl-5 pr-3 sm:pl-6">
          <div className="flex flex-wrap items-center gap-2">{header}</div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Schließen"
            className="rounded-full p-2.5 text-slate outline-none transition-colors hover:bg-ice hover:text-navy focus-visible:ring-[3px] focus-visible:ring-primary/40"
          >
            <X size={20} aria-hidden />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
