"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { setResourceSeen } from "@/features/resources/actions/resources";
import { OFFLINE } from "@/features/admin/components/FormDialog";
import { FOCUS } from "@/features/admin/components/styles";

/** „Als gesehen markieren“. Die Action liefert den neuen Stand, die Seite muss ihn nicht erst neu laden. */
export function SeenButton({ id, seen }: { id: string; seen: boolean }) {
  const [current, setCurrent] = useState(seen);
  const [lastSeen, setLastSeen] = useState(seen);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  // Neuer Stand vom Server: übernehmen. Kein key am Knopf, sonst ginge der Fokus verloren.
  if (seen !== lastSeen) {
    setLastSeen(seen);
    setCurrent(seen);
  }

  function toggle() {
    if (isPending) return;
    startTransition(async () => {
      const result = await setResourceSeen(id, !current).catch(() => ({ success: false as const, error: OFFLINE }));
      if (result.success) {
        setCurrent(result.seen ?? !current);
        setError("");
      } else setError(result.error);
    });
  }

  return (
    <div className="max-md:w-full">
      <button
        type="button"
        onClick={toggle}
        aria-disabled={isPending} // disabled nähme dem Knopf den Fokus
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 max-md:w-full text-sm font-bold transition-colors aria-disabled:opacity-60 ${FOCUS} ${
          current ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200" : "bg-ice text-navy hover:bg-navy hover:text-white"
        }`}
      >
        <Check size={16} aria-hidden />
        {current ? "Gesehen, zurücknehmen" : "Als gesehen markieren"}
      </button>
      <p role="alert" className="mt-2 text-sm font-semibold text-red-700 empty:hidden">
        {error}
      </p>
    </div>
  );
}
