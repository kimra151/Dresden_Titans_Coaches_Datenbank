/** Maße wie die Wochenansicht in PlanCalendar: unter md Zeilen, ab lg sieben Spalten */
export function PlanListSkeleton() {
  return (
    <>
      <p className="sr-only">Pläne werden geladen…</p>
      <div aria-hidden className="-mx-4 grid grid-cols-1 bg-white md:mx-0 md:gap-px md:rounded-2xl md:border md:border-neutral/60 md:bg-neutral/60 lg:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-neutral/60 bg-white px-4 py-2 md:min-h-16 md:border-0 lg:min-h-72 lg:items-start">
            <div className="h-4 w-20 animate-pulse rounded bg-navy/15" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-navy/15" />
          </div>
        ))}
      </div>
    </>
  );
}
