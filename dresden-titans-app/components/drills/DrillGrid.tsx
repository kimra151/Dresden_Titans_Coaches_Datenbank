import type { getDrills } from "@/lib/actions/drills";
import { drillsHref } from "@/lib/drill-filters";
import type { DrillFilters } from "@/lib/validations/drill";
import { DrillCard } from "./DrillCard";
import { DrillListCard } from "./DrillListCard";
import { Pagination } from "./Pagination";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";

interface DrillGridProps {
  /** Läuft schon: Die Seite startet die Abfrage, gewartet wird erst hier in der Suspense-Grenze */
  data: ReturnType<typeof getDrills>;
  filters: DrillFilters;
}

export async function DrillGrid({ data, filters }: DrillGridProps) {
  const result = await data;

  if (!result.success) return <ErrorState message={result.error} />;

  const { drills, total, totalPages, page, terms } = result.data;

  if (drills.length === 0) {
    // Treffer gibt es, nur nicht auf dieser Seite: alter Link oder inzwischen gelöschte Drills
    if (total > 0) {
      return (
        <EmptyState
          title="Diese Seite gibt es nicht"
          text={`Die Treffer enden auf Seite ${totalPages}.`}
          action={{ href: drillsHref({ ...filters, page: totalPages }), label: "Zur letzten Seite" }}
        />
      );
    }
    const hasOtherFilters = filters.category || filters.subcategories.length || filters.level || filters.search;
    if (filters.favorites && !hasOtherFilters) {
      return (
        <EmptyState
          title="Noch keine Favoriten"
          text="Öffne einen Drill und tippe auf das Herz, dann findest du ihn hier wieder."
          action={{ href: drillsHref({ ...filters, favorites: false, page: 1 }), label: "Alle Drills zeigen" }}
        />
      );
    }
    if (hasOtherFilters) {
      return (
        <EmptyState
          title="Keine Drills gefunden"
          text={
            filters.search
              ? `Zu „${filters.search}“ gibt es mit diesen Filtern keine Übungen. Prüfe die Schreibweise oder nimm weniger Wörter.`
              : "Für deine aktuellen Filterkriterien gibt es keine Übungen."
          }
          action={{
            // Ansicht und Sortierung bleiben, wie bei "Alle löschen" in der FilterBar
            href: drillsHref({
              ...filters,
              category: undefined,
              subcategories: [],
              level: undefined,
              favorites: false,
              search: "",
              sort: filters.sort === "relevance" ? "newest" : filters.sort,
              page: 1,
            }),
            label: "Filter zurücksetzen",
          }}
        />
      );
    }
    return <EmptyState title="Noch keine Drills" text="Sobald ein Drill freigegeben ist, erscheint er hier." />;
  }

  const isList = filters.view === "list";
  // Beim Umschalten entstehen neue Karten, deren CSS-Einblendung läuft dadurch von selbst
  const Card = isList ? DrillListCard : DrillCard;

  return (
    <>
      <div className="flex items-center justify-between mb-6 px-1 leading-5">
        <p className="text-[13px] text-slate font-medium">
          <span className="text-navy font-bold">{total}</span> {total === 1 ? "Drill" : "Drills"} gefunden
        </p>
        {totalPages > 1 && (
          <p className="text-[12px] text-slate font-medium">
            Seite {page} von {totalPages}
          </p>
        )}
      </div>

      <div className={isList ? "flex flex-col gap-3" : "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"}>
        {drills.map((drill, index) => (
          <Card key={drill.id} drill={drill} index={index} terms={terms} />
        ))}
      </div>

      {totalPages > 1 && (
        <Pagination
          current={page}
          totalPages={totalPages}
          href={(target) => `${drillsHref({ ...filters, page: target })}#treffer`}
        />
      )}
    </>
  );
}
