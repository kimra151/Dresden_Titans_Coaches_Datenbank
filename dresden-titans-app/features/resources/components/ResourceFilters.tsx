"use client";

import { useOptimistic, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATEGORIES, CATEGORY_LABELS, RESOURCE_KINDS, resourcesHref, type ResourceFilters, type Scope } from "@/features/resources/resources";
import { ResourceSearch } from "./ResourceSearch";

const KIND_FILTER_LABELS = { TOOL: "Tools", VIDEO: "Videos", PAPER: "Studien", BOOK: "Bücher" } as const;

function Chip({ href, active, onSelect, children }: { href: string; active: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      // Nur beim normalen Klick, ein neuer Tab öffnet weiter die Adresse
      onNavigate={(event) => {
        event.preventDefault();
        onSelect();
      }}
      aria-current={active || undefined}
      className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-xl border px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40 ${
        active ? "border-navy bg-navy text-white" : "border-neutral bg-white text-slate hover:bg-ice hover:text-navy"
      }`}
    >
      {children}
    </Link>
  );
}

/** Suche und Filter. Die Filter sind Links: Ein Klick auf den aktiven hebt ihn wieder auf. */
export function ResourceFilterBar({ scope, filters: active }: { scope: Scope; filters: ResourceFilters }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // Gilt sofort, nicht erst nach der Antwort des Servers: Schnelle Klicks und
  // Weitertippen bauen dadurch aufeinander auf, statt sich zu überschreiben (wie FilterBar bei den Drills)
  const [filters, setFilters] = useOptimistic(active);

  function apply(patch: Partial<ResourceFilters>, mode: "push" | "replace" = "push") {
    const next = { ...filters, ...patch };
    startTransition(() => {
      setFilters(next);
      router[mode](resourcesHref(scope, next), { scroll: false });
    });
  }
  const toggle = (patch: Partial<ResourceFilters>) => ({
    href: resourcesHref(scope, { ...filters, ...patch }),
    onSelect: () => apply(patch),
  });

  return (
    <div className="mb-6 flex flex-col gap-3">
      <ResourceSearch search={filters.search} isPending={isPending} onSearch={(search, mode) => apply({ search }, mode)} />
      {/* Am Handy eine Zeile zum Wischen, damit die Filter nicht den Bildschirm füllen */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">
        {scope === "resources" && (
          <div role="group" aria-label="Art" className="flex gap-2 md:flex-wrap">
            {RESOURCE_KINDS.map((kind) => (
              <Chip key={kind} {...toggle({ kind: filters.kind === kind ? undefined : (kind as ResourceFilters["kind"]) })} active={filters.kind === kind}>
                {KIND_FILTER_LABELS[kind as keyof typeof KIND_FILTER_LABELS]}
              </Chip>
            ))}
          </div>
        )}
        <div role="group" aria-label="Kategorie" className="flex gap-2 md:flex-wrap">
          {CATEGORIES.map((category) => (
            <Chip key={category} {...toggle({ category: filters.category === category ? undefined : category })} active={filters.category === category}>
              {CATEGORY_LABELS[category]}
            </Chip>
          ))}
        </div>
        {scope === "masterclasses" && (
          <Chip {...toggle({ unseen: !filters.unseen })} active={filters.unseen}>
            Noch nicht gesehen
          </Chip>
        )}
      </div>
    </div>
  );
}
