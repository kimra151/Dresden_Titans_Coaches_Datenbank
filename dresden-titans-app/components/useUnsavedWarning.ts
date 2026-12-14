"use client";

import { useEffect } from "react";

/** Fragt nach, bevor ungespeicherte Änderungen verloren gehen */
export function useUnsavedWarning(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;
    const ask = (event: Event) => {
      if (confirm("Nicht gespeicherte Änderungen verwerfen?")) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // Links innerhalb der App (auch im Menü) laden die Seite nicht neu und lösen kein beforeunload aus.
    // ponytail: Die Zurück-Taste des Browsers fragt nicht nach, dafür bietet Next keinen Haken
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest("a[href]");
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || link.getAttribute("target") === "_blank") return;
      ask(event);
    };
    // Die Suche in der Kopfzeile wechselt die Seite ohne Link
    const onSubmit = (event: SubmitEvent) => {
      if (event.target instanceof Element && event.target.matches('form[role="search"]')) ask(event);
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, [isDirty]);
}
