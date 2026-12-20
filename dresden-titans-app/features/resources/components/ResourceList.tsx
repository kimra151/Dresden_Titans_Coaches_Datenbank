import type { ResourcesResult } from "@/features/resources/actions/resources";
import { resourcesHref, type ResourceFilters, type Scope } from "@/features/resources/resources";
import type { ResourceKind } from "@prisma/client";
import { EmptyState } from "@/features/drills/components/EmptyState";
import { ErrorState } from "@/features/drills/components/ErrorState";
import { GRID_CLASS as GRID } from "@/features/drills/components/DrillCardParts";
import { ResourceCard } from "./ResourceCard";

const SECTIONS: { kind: ResourceKind; title: string }[] = [
  { kind: "TOOL", title: "Schnellzugriff" },
  { kind: "VIDEO", title: "Videos" },
  { kind: "PAPER", title: "Studien" },
  { kind: "BOOK", title: "Bücher" },
];

export function ResourceList({ result, scope, filters }: { result: ResourcesResult; scope: Scope; filters: ResourceFilters }) {
  if (!result.success) return <ErrorState message={result.error} />;
  const { items, canManage, truncated } = result;
  const noun = scope === "masterclasses" ? "Fortbildungen" : "Einträge";

  if (items.length === 0) {
    if (filters.search || filters.kind || filters.category || filters.unseen) {
      return (
        <EmptyState
          title="Keine Treffer"
          text={filters.search ? `Zu „${filters.search}“ gibt es mit diesen Filtern nichts. Prüfe die Schreibweise oder nimm weniger Wörter.` : "Für deine aktuellen Filter gibt es keine Einträge."}
          action={{ href: resourcesHref(scope, {}), label: "Filter zurücksetzen" }}
        />
      );
    }
    return (
      <EmptyState
        title={`Noch keine ${noun} eingetragen`}
        text={canManage ? "Mit „Hinzufügen“ legst du den ersten Eintrag an." : "Sobald ein Admin etwas einträgt, erscheint es hier."}
      />
    );
  }

  const count = (
    <div className="mb-3 px-1 leading-5 md:mb-6">
      <p className="text-sm text-slate">
        <span className="font-bold text-navy">{items.length}</span> {items.length === 1 ? "Eintrag" : "Einträge"} gefunden
        {truncated && " (die neuesten, es gibt mehr: Suche oder Filter eingrenzen)"}
      </p>
    </div>
  );

  if (scope === "masterclasses") {
    return (
      <>
        {count}
        <div className={GRID}>
          {items.map((resource, index) => (
            <ResourceCard key={resource.id} resource={resource} index={index} canManage={canManage} />
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      {count}
      {SECTIONS.map(({ kind, title }) => {
        const inSection = items.filter((resource) => resource.kind === kind);
        if (inSection.length === 0) return null;
        return (
          <section key={kind} aria-labelledby={`abschnitt-${kind}`} className="mb-10">
            <h2 id={`abschnitt-${kind}`} className="mb-3 px-1 font-montserrat text-xl font-bold text-navy md:mb-4">
              {title}
            </h2>
            <div className={GRID}>
              {inSection.map((resource, index) => (
                <ResourceCard key={resource.id} resource={resource} index={index} canManage={canManage} />
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
