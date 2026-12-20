import { defaultSort, type DrillFilters } from "@/features/drills/validation";

/** Baut den Query-String für /drills. Standardwerte fehlen, damit Links kurz bleiben. */
export function drillFiltersToQuery(filters: DrillFilters): string {
  const params = new URLSearchParams();
  if (filters.category) params.set("category", filters.category);
  if (filters.subcategories.length) params.set("subcategory", filters.subcategories.join(","));
  if (filters.level) params.set("level", filters.level);
  if (filters.search) params.set("search", filters.search);
  if (filters.favorites) params.set("favorites", "1");
  if (filters.sort !== defaultSort(filters.search)) params.set("sort", filters.sort);
  if (filters.view !== "grid") params.set("view", filters.view);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

/** Ändert den Suchtext. Wer keine Sortierung gewählt hat, bekommt die passende Vorgabe. */
export function withSearch(filters: DrillFilters, search: string): DrillFilters {
  const isDefaultSort = filters.sort === defaultSort(filters.search) || filters.sort === "relevance";
  return { ...filters, search, sort: isDefaultSort ? defaultSort(search) : filters.sort };
}

/** Link auf die Bibliothek mit diesen Filtern */
export function drillsHref(filters: DrillFilters): string {
  const query = drillFiltersToQuery(filters);
  return query ? `/drills?${query}` : "/drills";
}

/**
 * Seitenzahlen für die Pagination, null steht für die Auslassung "…".
 * Ab 8 Seiten immer genau 7 Plätze, damit die Pfeile beim Blättern nicht wandern.
 * Eine Auslassung ersetzt immer mindestens zwei Seiten, sonst könnte dort gleich die Zahl stehen.
 */
export function visiblePages(current: number, total: number): (number | null)[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, null, total];
  if (current >= total - 3) return [1, null, total - 4, total - 3, total - 2, total - 1, total];
  return [1, null, current - 1, current, current + 1, null, total];
}
