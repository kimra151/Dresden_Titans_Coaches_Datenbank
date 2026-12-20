"use client";

import { useAppSettings } from "@/features/shell/components/AppSettingsContext";
import {
  Suspense,
  use,
  useEffect,
  useEffectEvent,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpDown,
  ChevronDown,
  Heart,
  LayoutGrid,
  List,
  Loader2,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { Category } from "@prisma/client";
import type { GetCategoryCountsResult } from "@/features/drills/types";
import type { DrillFilters } from "@/features/drills/validation";
import { drillFiltersToQuery, withSearch } from "@/features/drills/filters";
import {
  ALL_CATEGORIES,
  ALL_SUBCATEGORIES,
  CATEGORY_LABELS,
  LEVEL_LABELS,
  SORT_LABELS,
} from "@/features/drills/labels";

import { addRecentSearch } from "@/features/drills/recent-searches";
import { presetFilters } from "@/features/drills/filter-presets";
import type { SharedPresets } from "@/features/drills/actions/filter-presets";
import { FilterPresets } from "./FilterPresets";
import { RecentSearches } from "./RecentSearches";

const SEARCH_DEBOUNCE_MS = 350;
const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";
// 44 px unter lg und bei Touch
const TOUCH = "max-lg:min-h-11 pointer-coarse:min-h-11";
const TOUCH_W = "max-lg:min-w-11 pointer-coarse:min-w-11";

// Ohne "ALL": "Alle Level" ist hier der leere Eintrag
const LEVEL_OPTIONS = Object.entries(LEVEL_LABELS).filter(([value]) => value !== "ALL");

type CountsPromise = Promise<GetCategoryCountsResult>;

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
    <button
      type="button"
      onClick={() => apply({ favorites: !filters.favorites })}
      aria-pressed={filters.favorites}
      className={`flex shrink-0 items-center gap-2 self-start rounded-xl border px-4 py-3 text-base font-semibold transition-colors md:text-sm ${TOUCH} ${FOCUS_RING} ${
        filters.favorites
          ? "border-transparent bg-navy text-white"
          : "border-neutral/80 bg-ice/50 text-slate hover:bg-ice hover:text-navy"
      }`}
    >
      <Heart size={16} className={filters.favorites ? "fill-current" : ""} aria-hidden />
      {/* Zwischen md und lg reicht der Platz neben der Suche nur für das Herz */}
      <span className="md:sr-only lg:not-sr-only">Favoriten</span>
    </button>
  );

  const viewToggle = (
    <div
      role="group"
      aria-label="Ansicht"
      className="flex shrink-0 gap-1 self-start rounded-xl border border-neutral/80 bg-ice/50 p-1"
    >
      {(
        [
          ["grid", "Rasteransicht", LayoutGrid],
          ["list", "Listenansicht", List],
        ] as const
      ).map(([view, label, Icon]) => (
        <button
          key={view}
          type="button"
          // Andere Darstellung derselben Treffer: Seite behalten, kein Schritt für die Zurück-Taste
          onClick={() => apply({ view, page: filters.page }, "replace")}
          aria-label={label}
          aria-pressed={filters.view === view}
          className={`flex items-center justify-center rounded-lg p-2.5 transition-colors ${TOUCH} ${TOUCH_W} ${FOCUS_RING} ${
            filters.view === view ? "bg-navy text-white" : "text-slate hover:bg-ice hover:text-navy"
          }`}
        >
          <Icon size={16} />
        </button>
      ))}
    </div>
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

      {(sheetFilterCount > 0 || filters.search) && (
        // Am Handy steht der Suchbegriff schon im Feld, samt X zum Leeren
        <div className={`mt-3 flex flex-wrap items-center gap-2 px-1 ${sheetFilterCount > 0 ? "" : "max-md:hidden"}`}>
          <span className="text-xs text-slate">Aktiv:</span>
          {filters.category && (
            <FilterBadge
              label={CATEGORY_LABELS[filters.category]}
              onRemove={() => {
                setCategory();
                focusBar();
              }}
            />
          )}
          {ALL_SUBCATEGORIES.filter(({ value }) => filters.subcategories.includes(value)).map(
            ({ value, label }) => (
              <FilterBadge
                key={value}
                label={label}
                onRemove={() => {
                  toggleSubcategory(value);
                  focusBar();
                }}
              />
            ),
          )}
          {filters.level && (
            <FilterBadge
              label={LEVEL_LABELS[filters.level]}
              onRemove={() => {
                apply({ level: undefined });
                focusBar();
              }}
            />
          )}
          {filters.favorites && (
            <FilterBadge
              label="Favoriten"
              onRemove={() => {
                apply({ favorites: false });
                focusBar();
              }}
            />
          )}
          {filters.search && (
            <FilterBadge
              label={`„${filters.search}“`}
              onRemove={() => {
                clearSearch();
                focusBar();
              }}
            />
          )}
          <button
            type="button"
            onClick={() => {
              clearAll();
              focusBar();
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-white hover:text-navy ${TOUCH} ${FOCUS_RING}`}
          >
            Alle löschen
          </button>
        </div>
      )}

      {/* Sagt Screenreadern nach jeder Änderung die neue Trefferzahl an */}
      <p role="status" className="sr-only">
        <Suspense fallback={null}>
          <ResultCount counts={counts} category={filters.category} /> gefunden
        </Suspense>
      </p>

      {/* Natives <dialog>: Focus-Trap, ESC und Rückgabe des Fokus übernimmt der Browser */}
      <dialog
        ref={sheetRef}
        id="drill-filter-sheet"
        aria-labelledby="drill-filter-sheet-title"
        onClose={() => setIsSheetOpen(false)}
        onClick={(event) => {
          // Der Inhalt füllt den Dialog ganz aus, ein direkter Treffer ist also der Hintergrund
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="sheet"
      >
        <div className="flex flex-col gap-6 px-5 pt-5">
          <div className="flex items-center justify-between">
            <h2 id="drill-filter-sheet-title" className="text-xl font-bold">
              Filter
            </h2>
            <button
              type="button"
              onClick={() => sheetRef.current?.close()}
              aria-label="Filter schließen"
              className={`-mr-2 flex size-11 items-center justify-center rounded-lg text-slate hover:bg-ice hover:text-navy ${FOCUS_RING}`}
            >
              <X size={18} />
            </button>
          </div>

          {categoryPills}
          {subcategoryPills}
          <div className="flex flex-col gap-3">
            {favoritesToggle}
            {selects}
          </div>

          {/* Bleibt unten stehen, während der Inhalt scrollt */}
          <div className="sticky bottom-0 -mx-5 flex gap-3 border-t border-neutral/40 bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
            <button
              type="button"
              onClick={clearAll}
              className={`min-h-11 rounded-xl border border-neutral/80 px-4 py-3 text-sm font-bold text-slate ${FOCUS_RING}`}
            >
              Alle löschen
            </button>
            <button
              type="button"
              onClick={() => sheetRef.current?.close()}
              className={`min-h-11 flex-1 rounded-xl bg-navy px-4 py-3 text-sm font-bold text-white ${FOCUS_RING}`}
            >
              <Suspense fallback="Drills">
                <ResultCount counts={counts} category={filters.category} />
              </Suspense>{" "}
              anzeigen
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}

/** Treffer einer Kategorie, ohne Kategorie die Summe. null, wenn das Laden fehlschlug. */
function useCount(counts: CountsPromise, category?: Category): number | null {
  const result = use(counts);
  if (!result.success) return null;
  if (category) return result.counts[category] ?? 0;
  return Object.values(result.counts).reduce((sum, count) => sum + count, 0);
}

function CountBadge({
  counts,
  category,
  isActive,
}: {
  counts: CountsPromise;
  category?: Category;
  isActive: boolean;
}) {
  const count = useCount(counts, category);
  if (count === null) return null;
  return (
    <span
      className={`ml-2 rounded-full px-1.5 text-xs leading-5 tabular-nums ${
        isActive ? "bg-white/20" : "bg-white text-slate"
      }`}
    >
      {count}
      <span className="sr-only"> Drills</span>
    </span>
  );
}

function ResultCount({ counts, category }: { counts: CountsPromise; category?: Category }) {
  const count = useCount(counts, category);
  if (count === null) return "Drills";
  return `${count} ${count === 1 ? "Drill" : "Drills"}`;
}

function Pill({
  isActive,
  small = false,
  onClick,
  children,
}: {
  isActive: boolean;
  small?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const activeColor = small
    ? "border-transparent bg-cyan text-navy"
    : "border-transparent bg-navy text-white";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      className={`inline-flex items-center rounded-xl border text-xs font-bold transition-colors ${TOUCH} ${FOCUS_RING} ${
        small ? "px-3 py-1.5" : "px-4 py-2"
      } ${isActive ? activeColor : "border-neutral/80 bg-ice/50 text-slate hover:border-primary/40 hover:bg-ice hover:text-navy"}`}
    >
      {children}
    </button>
  );
}

/** Natives <select>: Tastatur, ESC und Auf/Zu-Ansage für Screenreader bringt der Browser mit */
function FilterSelect({
  label,
  icon,
  value,
  options,
  onChange,
}: {
  label: string;
  icon: ReactNode;
  value: string;
  options: [value: string, label: string][];
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative text-slate">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">{icon}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`w-full cursor-pointer appearance-none rounded-xl border border-neutral/80 bg-ice/50 py-3 pl-10 pr-9 text-base font-semibold transition-colors hover:bg-ice hover:text-navy md:text-sm ${TOUCH} ${FOCUS_RING}`}
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" />
    </div>
  );
}

function FilterBadge({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className={`inline-flex max-w-full items-center gap-1 rounded-lg border border-cyan/40 bg-white py-1 pl-3 pr-1 text-xs font-bold text-primary max-lg:py-0 max-lg:pr-0 pointer-coarse:py-0 pointer-coarse:pr-0 ${TOUCH}`}>
      <span className="truncate">{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Filter ${label} entfernen`}
        className={`flex items-center justify-center rounded-md p-1.5 transition-colors hover:bg-ice hover:text-navy ${TOUCH} ${TOUCH_W} ${FOCUS_RING}`}
      >
        <X size={12} />
      </button>
    </span>
  );
}
