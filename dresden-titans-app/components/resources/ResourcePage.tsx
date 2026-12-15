import { getResources } from "@/lib/actions/resources";
import { resourceUrlSchema, type Scope } from "@/lib/resources";
import { ResourceBrowser, ResourceHeader } from "./ResourceBrowser";

/** Beide Listen: Die Adresse ist die einzige Quelle der Filter */
export async function ResourcePage({ scope, searchParams }: { scope: Scope; searchParams: Promise<Record<string, unknown>> }) {
  const filters = resourceUrlSchema.parse(await searchParams);
  return (
    <div className="max-w-[1400px] mx-auto pb-16 sm:px-6">
      <ResourceBrowser scope={scope} filters={filters} initial={await getResources({ scope, ...filters })} />
    </div>
  );
}

/** Ladezustand beider Seiten */
export function ResourcePageSkeleton({ scope }: { scope: Scope }) {
  return (
    <div className="max-w-[1400px] mx-auto pb-16 sm:px-6">
      <ResourceHeader scope={scope} />
      <p className="sr-only">Einträge werden geladen…</p>
      <div aria-hidden className="animate-pulse">
        <div className="mb-6 h-11 rounded-xl bg-navy/15" />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-44 rounded-2xl border border-neutral/60 bg-navy/15" />
          ))}
        </div>
      </div>
    </div>
  );
}
