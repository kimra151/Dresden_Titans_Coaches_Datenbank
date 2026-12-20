import { getResources } from "@/features/resources/actions/resources";
import { resourceUrlSchema, type Scope } from "@/features/resources/resources";
import { ResourceBrowser, ResourceHeader } from "./ResourceBrowser";

/** Beide Listen: Die Adresse ist die einzige Quelle der Filter */
export async function ResourcePage({ scope, searchParams }: { scope: Scope; searchParams: Promise<Record<string, unknown>> }) {
  const filters = resourceUrlSchema.parse(await searchParams);
  return (
    <div className="page-container">
      <ResourceBrowser scope={scope} filters={filters} initial={await getResources({ scope, ...filters })} />
    </div>
  );
}

/** Ladezustand beider Seiten */
export function ResourcePageSkeleton({ scope }: { scope: Scope }) {
  return (
    <div className="page-container">
      <ResourceHeader scope={scope} />
      <p className="sr-only">Einträge werden geladen…</p>
      <div aria-hidden className="animate-pulse motion-reduce:animate-none">
        <div className="mb-3 h-11 rounded-xl bg-navy/15 md:mb-6" />
        <div className="-mx-4 flex flex-col bg-white md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:bg-transparent xl:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="border-b border-neutral/60 px-4 py-3 md:h-44 md:rounded-2xl md:border md:bg-navy/15 md:p-0">
              <div className="h-4 w-2/3 rounded bg-navy/15 md:hidden" />
              <div className="mt-2 h-4 w-1/2 rounded bg-navy/15 md:hidden" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
