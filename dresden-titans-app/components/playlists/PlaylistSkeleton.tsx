export function PlaylistSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i}>
          <div className="relative aspect-square w-full mb-4">
            <div className="absolute top-4 inset-x-8 bottom-0 rounded-3xl bg-slate-200 animate-pulse" />
            <div className="absolute top-2 inset-x-4 bottom-2 rounded-3xl bg-slate-200 animate-pulse" />
            <div className="absolute inset-x-0 top-0 bottom-4 rounded-3xl bg-slate-200 animate-pulse" />
          </div>
          <div className="px-2 space-y-2">
            <div className="h-5 w-3/4 bg-slate-200 rounded animate-pulse" />
            <div className="h-3 w-1/2 bg-slate-200 rounded animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}
