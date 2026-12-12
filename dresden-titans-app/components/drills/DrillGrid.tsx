import { Suspense } from "react";
import { getDrills } from "@/lib/actions/drills";
import { DrillCard } from "./DrillCard";
import { Pagination } from "./Pagination";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { DrillGridSkeleton } from "./skeletons";

// HINWEIS: "use client" und framer-motion wurden entfernt, 
// da dies eine Server Component ist.

interface DrillGridProps {
  data: ReturnType<typeof getDrills>;
}

export async function DrillGrid({ data }: DrillGridProps) {
  const result = await data;

  if (!result.success || !result.data) {
    return <ErrorState message={result.error || "Fehler beim Laden der Drills."} />;
  }

  const { drills, total, totalPages, page } = result.data;

  if (drills.length === 0) {
    return <EmptyState />;
  }

  return (
    <>
      {/* Results Header */}
      {/* motion.div wurde durch ein normales div ersetzt */}
      <div className="flex items-center justify-between mb-6 px-1 animate-in fade-in duration-300">
        <p className="text-[13px] text-white/30 font-medium">
          <span className="text-white/60 font-bold">{total}</span>{" "}
          {total === 1 ? "Drill" : "Drills"} gefunden
        </p>
        {totalPages > 1 && (
          <p className="text-[12px] text-white/20 font-medium">
            Seite {page} von {totalPages}
          </p>
        )}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {drills.map((drill, idx) => (
          <DrillCard key={drill.id} drill={drill} index={idx} />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} />}
    </>
  );
}

export function DrillGridWithSuspense({
  data,
  filterKey,
}: {
  data: ReturnType<typeof getDrills>;
  filterKey: string;
}) {
  return (
    <Suspense fallback={<DrillGridSkeleton />} key={filterKey}>
      <DrillGrid data={data} />
    </Suspense>
  );
}