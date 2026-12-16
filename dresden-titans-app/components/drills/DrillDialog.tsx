"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

interface DrillDialogProps {
  /** Name des Dialogs für Screenreader */
  label: string;
  /** In der Kopfzeile, neben dem Schließen-Knopf */
  header?: ReactNode;
  /** Symbole rechts in der Kopfzeile (je 44 px). Ab lg steht danach noch der Schließen-Knopf. */
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * Dialog, der an der Adresse hängt: Schließen heißt zurück.
 * Natives <dialog>: Focus-Trap, ESC, aria-modal und die Rückgabe des Fokus übernimmt der
 * Browser. Die Seite dahinter hält globals.css fest (html:has(dialog:modal)).
 */
export function DrillDialog({ label, header, actions, children }: DrillDialogProps) {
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
      className="dialog-full md:h-[90dvh] md:w-[calc(100%-3rem)] md:max-w-6xl md:bg-slate-50 md:shadow-lg"
    >
      {/* Füllt den Dialog ganz aus, ein direkter Treffer oben ist also der Hintergrund */}
      <div className="flex h-full flex-col pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:p-0">
        {/* Unter lg Schließen links, ab lg rechts außen; im Quelltext bleibt er zuerst */}
        <header className="flex min-h-14 shrink-0 items-center gap-2 border-b border-neutral/60 bg-white pb-2 pl-2 pr-2 pt-[calc(0.5rem+env(safe-area-inset-top))] md:pt-2 lg:pl-6 lg:pr-3">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Schließen"
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-slate outline-none transition-colors hover:bg-ice hover:text-navy focus-visible:ring-[3px] focus-visible:ring-primary/40 lg:order-last"
          >
            <X size={20} aria-hidden />
          </button>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{header}</div>
          <div className="flex shrink-0 items-center">{actions}</div>
        </header>
        {children}
      </div>
    </dialog>
  );
}
