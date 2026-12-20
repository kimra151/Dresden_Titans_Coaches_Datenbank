"use client";

import { GraduationCap, Library } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { getResources, type ResourcesResult } from "@/features/resources/actions/resources";
import { resourcesHref, type ResourceFilters, type Scope } from "@/features/resources/resources";
import { FOCUS } from "@/features/admin/components/styles";
import { PageHeader } from "@/features/drills/components/PageHeader";
import { ReloadContext, useFresh } from "./fresh";
import { AddResourceButton } from "./ResourceAdmin";
import { ResourceFilterBar } from "./ResourceFilters";
import { ResourceList } from "./ResourceList";

const HEADER = {
  resources: { icon: Library, title: "Resources", text: "Tools, Videos, Studien und Bücher für deine Arbeit als Coach." },
  masterclasses: { icon: GraduationCap, title: "Fortbildungen", text: "Fortbildungen und Vorträge. Markiere, was du schon gesehen hast." },
} as const;

export function ResourceHeader({ scope, action }: { scope: Scope; action?: ReactNode }) {
  return <PageHeader {...HEADER[scope]} action={action} />;
}

export function ResourceBrowser({ scope, filters, initial }: { scope: Scope; filters: ResourceFilters; initial: ResourcesResult }) {
  const [result, reload] = useFresh(initial, resourcesHref(scope, filters), () => getResources({ scope, ...filters }));
  const hits = useRef<HTMLElement>(null);

  // Nach Löschen oder Ändern kann die Karte samt fokussiertem Knopf verschwunden sein
  useEffect(() => {
    if (result !== initial && document.activeElement === document.body) hits.current?.focus({ preventScroll: true });
  }, [result, initial]);

  return (
    <ReloadContext value={reload}>
      <ResourceHeader scope={scope} action={result.success && result.canManage ? <AddResourceButton scope={scope} /> : undefined} />
      <ResourceFilterBar scope={scope} filters={filters} />
      {/* Bleibt immer im Baum, sonst sagt der Screenreader die neue Trefferzahl nicht an */}
      <p role="status" className="sr-only">
        {result.success && `${result.items.length} ${result.items.length === 1 ? "Eintrag" : "Einträge"} gefunden`}
      </p>
      <section ref={hits} tabIndex={-1} aria-label="Treffer" className={`rounded-xl ${FOCUS}`}>
        <ResourceList result={result} scope={scope} filters={filters} />
      </section>
    </ReloadContext>
  );
}
