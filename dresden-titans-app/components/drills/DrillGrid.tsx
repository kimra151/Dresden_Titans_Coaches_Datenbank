import { getDrills } from "@/lib/actions/drills";
import { DrillCard } from "./DrillCard";
import { Pagination } from "./Pagination";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";

interface DrillGridProps {
  data: ReturnType<typeof getDrills>;
}

export async function DrillGrid({ data }: DrillGridProps) {
  const result = await data;

  if (!result.success || !result.data) {
    return <ErrorState message={result.error || "Fehler beim Laden."} />;
  }

  const { drills, total, totalPages, page } = result.data;

  if (drills.length === 0) {
    return <EmptyState />;
  }

  return (
    <>
      {/* Results Count */}
      <div className="flex items-center justify-between mb-4 px-1">
        <p className="text-[13px] text-slate-500 font-medium">
          {total} {total === 1 ? "Drill" : "Drills"} gefunden
        </p>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {drills.map((drill) => (
          <DrillCard key={drill.id} drill={drill} />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} />
      )}
    </>
  );
}
