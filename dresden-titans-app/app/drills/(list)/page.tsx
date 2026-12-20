import { Clock } from "lucide-react";
import { Suspense } from "react";
import { getDrillCategoryCounts, getDrills } from "@/features/drills/actions/drills";
import { getFilterPresets } from "@/features/drills/actions/filter-presets";
import { FilterBar } from "@/features/drills/components/FilterBar";
import { DrillGrid } from "@/features/drills/components/DrillGrid";
import { DrillGridSkeleton, DrillListSkeleton } from "@/features/drills/components/skeletons";
import { PageHeader } from "@/features/drills/components/PageHeader";
import { drillUrlSchema } from "@/features/drills/validation";

export default async function DrillsPage({ searchParams }: PageProps<"/drills">) {
  const filters = drillUrlSchema.parse(await searchParams);
  const { view, ...query } = filters;

  // Beide Abfragen starten hier ohne await, damit sie parallel laufen
  const drillsPromise = getDrills({ ...query, limit: 12 });
  const countsPromise = getDrillCategoryCounts({
    level: query.level,
    search: query.search,
    subcategories: query.subcategories,
    favorites: query.favorites,
  });
  // Mit await: eine kleine Abfrage, dafür springt die Seite nicht, wenn die Schnellfilter erscheinen
  const presets = await getFilterPresets();

  return (
    <div className="page-container">
      <PageHeader icon={Clock} title="Drills & Games Vault" text="Strukturierte Übungen, Small-Sided Games und Trainingsprinzipien für deine Einheiten." />

      <FilterBar active={filters} counts={countsPromise} presets={presets} />

      {/* Sprungziel der Pagination. Der Abstand hält es unter der festen Kopfzeile frei. */}
      <section id="treffer" tabIndex={-1} aria-label="Treffer" className="scroll-mt-24 outline-none">
        {/* Die Ansicht fehlt im key: Umschalten soll kein Skeleton zeigen */}
        <Suspense
          fallback={view === "list" ? <DrillListSkeleton /> : <DrillGridSkeleton />}
          key={JSON.stringify(query)}
        >
          <DrillGrid data={drillsPromise} filters={filters} />
        </Suspense>
      </section>
    </div>
  );
}
