export function PlanListSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-3">
          <div className="flex items-start justify-between">
            <div className="w-10 h-10 rounded-xl bg-slate-200 animate-pulse" />
            <div className="h-3 w-12 bg-slate-200 rounded animate-pulse" />
          </div>
          <div className="h-5 w-3/4 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-full bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-1/2 bg-slate-200 rounded animate-pulse" />
        </div>
      ))}
    </div>
  );
}
