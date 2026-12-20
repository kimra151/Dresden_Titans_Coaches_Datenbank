"use client";

import { useAppSettings } from "@/features/shell/components/AppSettingsContext";

import { Suspense, useEffect, useEffectEvent, useOptimistic, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";

import { ArrowUpDown, Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import type { Category } from "@prisma/client";

import type { DrillFilters } from "@/features/drills/validation";

import { drillFiltersToQuery, withSearch } from "@/features/drills/filters";

import { ALL_CATEGORIES, ALL_SUBCATEGORIES, LEVEL_LABELS, SORT_LABELS } from "@/features/drills/labels";

import { addRecentSearch } from "@/features/drills/recent-searches";

import { presetFilters } from "@/features/drills/filter-presets";

import type { SharedPresets } from "@/features/drills/actions/filter-presets";

import { FilterPresets } from "./FilterPresets";

import { RecentSearches } from "./RecentSearches";

import { CountBadge, FavoritesToggle, FilterSelect, FOCUS_RING, Pill, ResultCount, ViewToggle, type CountsPromise } from "./FilterBarParts";
import { ActiveFilterBadges, FilterSheet } from "./FilterBarPanels";


const SEARCH_DEBOUNCE_MS = 350;

// Ohne "ALL": "Alle Level" ist hier der leere Eintrag
const LEVEL_OPTIONS = Object.entries(LEVEL_LABELS).filter(([value]) => value !== "ALL");

interface FilterBarProps {
  /** Geprüfte Filter aus der Adresse. Sie ist die einzige Quelle, hier liegt kein zweiter Stand. */
  active: DrillFilters;
  counts: CountsPromise;
  presets: SharedPresets;
}

export function FilterBar({ active, counts, presets }: FilterBarProps) {
  const { inactiveCategories } = useAppSettings();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  // Zeigt die Auswahl sofort, nicht erst nach der Antwort des Servers. Schnelle
  // Klicks hintereinander bauen dadurch aufeinander auf, statt sich zu überschreiben.
  const [filters, setFilters] = useOptimistic(active);

  const [text, setText] = useState(active.search);
  const [seenSearch, setSeenSearch] = useState(active.search);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const barRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);

  // Suche von außen geändert (Zurück-Taste, "Filter zurücksetzen"): Feld nachziehen.
  // Bei eigenen Änderungen stimmt der Text schon und bleibt beim Weitertippen unberührt.
  if (filters.search !== seenSearch) {
    setSeenSearch(filters.search);
    if (text.trim() !== filters.search) setText(filters.search);
  }

  function apply(patch: Partial<DrillFilters>, mode: "push" | "replace" = "push") {
    // Noch nicht abgeschickter Suchtext geht mit. Jede Filteränderung beginnt auf Seite 1.
    const { search = text.trim(), ...rest } = patch;
    const next: DrillFilters = { ...withSearch(filters, search), page: 1, ...rest };
    const query = drillFiltersToQuery(next);
    startTransition(() => {
      setFilters(next);
      router[mode](query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  }

  // replace: Nicht jede Tipp-Pause soll ein Schritt für die Zurück-Taste sein
  const commitSearch = useEffectEvent(() => apply({}, "replace"));
  useEffect(() => {
    if (text.trim() === filters.search) return;
    const timer = setTimeout(() => commitSearch(), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, filters.search]);

  function clearSearch() {
    setText("");
    apply({ search: "" });
  }

  function setCategory(category?: Category) {
    // Spielformen sind nur bei gewählter Kategorie sichtbar
    apply(category ? { category } : { category, subcategories: [] });
  }

  function toggleSubcategory(value: DrillFilters["subcategories"][number]) {
    const { subcategories } = filters;
    apply({
      subcategories: subcategories.includes(value)
        ? subcategories.filter((sub) => sub !== value)
        : [...subcategories, value],
    });
  }

  function clearAll() {
    setText("");
    apply({
      category: undefined,
      subcategories: [],
      level: undefined,
      favorites: false,
      search: "",
    });
  }

  /** Ersetzt alle Filter samt Sortierung, nur die Ansicht bleibt. Ein leerer Query setzt zurück. */
  function applyPreset(query: string) {
    const preset = presetFilters(query);
    setText(preset.search);
    apply({ ...preset, view: filters.view });
  }

  // Der angeklickte Knopf verschwindet, der Fokus soll trotzdem hier bleiben
  function focusBar() {
    barRef.current?.focus({ preventScroll: true });
  }

  function openSheet() {
    sheetRef.current?.showModal();
    setIsSheetOpen(true);
  }

  const sheetFilterCount =
    (filters.category ? 1 : 0) + (filters.level ? 1 : 0) + (filters.favorites ? 1 : 0) + filters.subcategories.length;

  // Wird zweimal gebraucht: in der Leiste (ab md) und im Bottom Sheet
  const categoryPills = (
    <div role="group" aria-label="Kategorie" className="flex flex-wrap gap-2">
      {ALL_CATEGORIES.filter(({ value }) => value === "ALL" || value === filters.category || !inactiveCategories.includes(value)).map(({ value, label }) => {
        const category = value === "ALL" ? undefined : value;
        const isActive = filters.category === category;
        return (
          <Pill key={value} isActive={isActive} onClick={() => setCategory(category)}>
            {label}
            {/* Hält den Platz frei, sonst wachsen die Knöpfe, sobald die Zahlen da sind */}
            <Suspense
              fallback={<span className="ml-2 h-5 w-6 rounded-full bg-current/15 animate-pulse" aria-hidden />}
            >
              <CountBadge counts={counts} category={category} isActive={isActive} />
            </Suspense>
          </Pill>
        );
      })}
    </div>
  );

  const subcategoryPills = filters.category && (
    <div role="group" aria-label="Spielform" className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs text-slate" aria-hidden>
        Spielform
      </span>
      {ALL_SUBCATEGORIES.map(({ value, label }) => (
        <Pill
          key={value}
          small
          isActive={filters.subcategories.includes(value)}
          onClick={() => toggleSubcategory(value)}
        >
          {label}
        </Pill>
      ))}
    </div>
  );

  const selects = (
    <>
      <FilterSelect
        label="Level"
        icon={<SlidersHorizontal size={15} />}
        value={filters.level ?? ""}
        options={[["", LEVEL_LABELS.ALL], ...LEVEL_OPTIONS]}
        onChange={(value) => apply({ level: (value || undefined) as DrillFilters["level"] })}
      />
      <FilterSelect
        label="Sortierung"
        icon={<ArrowUpDown size={15} />}
        value={filters.sort}
        options={Object.entries(SORT_LABELS).filter(([value]) => value !== "relevance" || filters.search)}
        onChange={(value) => apply({ sort: value as DrillFilters["sort"] })}
      />
    </>
  );

  const favoritesToggle = (
    <FavoritesToggle isActive={filters.favorites} onToggle={() => apply({ favorites: !filters.favorites })} />
  );

  const viewToggle = (
    <ViewToggle
      view={filters.view}
      // Andere Darstellung derselben Treffer: Seite behalten, kein Schritt für die Zurück-Taste
      onChange={(view) => apply({ view, page: filters.page }, "replace")}
    />
  );


  return (
    <section
      ref={barRef}
      tabIndex={-1}
      role="search"
      aria-label="Drills filtern"
      aria-busy={isPending}
      className="mb-4 outline-none md:mb-10"
    >
      <div className="flex flex-col gap-4 md:rounded-2xl md:border md:border-neutral/60 md:bg-white md:p-4 md:shadow-lg md:shadow-navy/5">
        {/* Auf dem Tablet bekommt die Suche eine eigene Zeile, sonst bleibt neben den Auswahlfeldern kein Platz */}
        <div className="flex items-center gap-3 md:max-lg:flex-wrap">
          <div
            className="relative min-w-0 flex-1 md:max-lg:basis-full"
            onFocus={() => setIsSearchFocused(true)}
            onBlur={(event) => {
              if (event.currentTarget.contains(event.relatedTarget)) return;
              setIsSearchFocused(false);
              // Erst beim Verlassen merken, beim Tippen kämen lauter halbe Wörter in den Verlauf
              addRecentSearch(text);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") setIsSearchFocused(false);
            }}
          >
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate">
              {isPending ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            </span>
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              maxLength={100}
              placeholder="Drills suchen…"
              aria-label="Drills durchsuchen"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setIsSearchFocused(true);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") addRecentSearch(text);
              }}
              className="min-h-11 w-full rounded-xl border border-neutral/80 bg-white py-3 pl-11 pr-11 text-base md:bg-ice/50 font-medium text-navy outline-none transition-colors placeholder:text-slate/70 hover:bg-ice focus:border-primary/50 focus:bg-white focus:ring-[3px] focus:ring-primary/20 md:text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {text && (
              <button
                type="button"
                onClick={() => {
                  clearSearch();
                  inputRef.current?.focus();
                }}
                aria-label="Suche löschen"
                className={`absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-slate transition-colors hover:text-navy lg:pointer-fine:right-2 lg:pointer-fine:size-8 ${FOCUS_RING}`}
              >
                <X size={14} />
              </button>
            )}
            {isSearchFocused && !text && (
              <RecentSearches
                onSelect={(search) => {
                  setText(search);
                  apply({ search });
                  addRecentSearch(search);
                  inputRef.current?.focus();
                }}
                onClear={() => inputRef.current?.focus()}
              />
            )}
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {favoritesToggle}
            {selects}
            {viewToggle}
          </div>

          <button
            type="button"
            onClick={openSheet}
            aria-haspopup="dialog"
            aria-expanded={isSheetOpen}
            aria-controls="drill-filter-sheet"
            className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-neutral/80 bg-white px-4 py-3 text-sm font-semibold text-navy md:hidden ${FOCUS_RING}`}
          >
            <SlidersHorizontal size={16} />
            Filter
            {sheetFilterCount > 0 && (
              <span className="rounded-full bg-navy px-1.5 text-xs font-bold leading-5 text-white">
                {sheetFilterCount}
                <span className="sr-only"> aktiv</span>
              </span>
            )}
          </button>
        </div>

        <div className="hidden flex-col gap-4 md:flex">
          {categoryPills}
          {subcategoryPills && <div className="border-t border-neutral/40 pt-4">{subcategoryPills}</div>}
        </div>
      </div>

      <FilterPresets {...presets} filters={filters} onApply={applyPreset} onFocusLost={focusBar} />

      <ActiveFilterBadges
        filters={filters}
        sheetFilterCount={sheetFilterCount}
        onApply={apply}
        onClearCategory={setCategory}
        onToggleSubcategory={toggleSubcategory}
        onClearSearch={clearSearch}
        onClearAll={clearAll}
        onFocusBar={focusBar}
      />


      {/* Sagt Screenreadern nach jeder Änderung die neue Trefferzahl an */}
      <p role="status" className="sr-only">
        <Suspense fallback={null}>
          <ResultCount counts={counts} category={filters.category} /> gefunden
        </Suspense>
      </p>

      <FilterSheet
        sheetRef={sheetRef}
        onClosed={() => setIsSheetOpen(false)}
        onClearAll={clearAll}
        counts={counts}
        category={filters.category}
      >
        {categoryPills}
        {subcategoryPills}
        <div className="flex flex-col gap-3">
          {favoritesToggle}
          {selects}
        </div>
      </FilterSheet>
    </section>
  );
}
