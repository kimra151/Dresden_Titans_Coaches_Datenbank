// Gilt für alle Unterseiten der Verwaltung: Überschrift und Zeilen mit Linien, ohne etwas Seitenspezifisches zu behaupten.
export default function AdminLoading() {
  return (
    <div className="page-container">
      <p role="status" className="sr-only">Wird geladen…</p>
      <div aria-hidden>
        <div className="mb-8 h-9 w-64 max-w-full animate-pulse rounded bg-navy/15 motion-reduce:animate-none" />
        <div className="divide-y divide-neutral/60 border-y border-neutral/60">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex min-h-14 items-center gap-4 px-2 py-3">
              <div className="h-6 w-16 shrink-0 animate-pulse rounded bg-navy/15 motion-reduce:animate-none" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-navy/15 motion-reduce:animate-none" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
