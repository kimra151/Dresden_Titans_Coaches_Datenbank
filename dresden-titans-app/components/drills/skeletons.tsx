export function DrillGridSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex flex-col bg-white rounded-3xl overflow-hidden border border-slate-200/70 shadow-sm">
          <div className="aspect-video w-full bg-slate-200 animate-pulse" />
          <div className="p-6 space-y-3">
            <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
            <div className="h-5 w-full bg-slate-200 rounded animate-pulse" />
            <div className="h-4 w-3/4 bg-slate-200 rounded animate-pulse" />
            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              <div className="w-6 h-6 rounded-full bg-slate-200 animate-pulse" />
              <div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
