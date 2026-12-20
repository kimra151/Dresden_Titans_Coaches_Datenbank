/** Maße wie die Zeilen in PlaylistGrid: unter md eine Liste, ab md zwei, ab xl drei Spalten */
export function PlaylistSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div aria-hidden className="-mx-4 flex flex-col bg-white md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:bg-transparent xl:grid-cols-3 2xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex gap-3 border-b border-neutral/60 bg-white px-4 py-3 md:flex-col md:gap-0 md:overflow-hidden md:rounded-2xl md:border md:p-0">
          <div className="aspect-[16/10] w-[120px] shrink-0 animate-pulse rounded-lg bg-navy/15 md:w-full md:rounded-none" />
          <div className="min-w-0 flex-1 space-y-2 md:p-4">
            <div className="h-4 w-3/4 animate-pulse rounded bg-navy/15" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-navy/15" />
          </div>
        </div>
      ))}
    </div>
  );
}
