import { Suspense, type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";
import type { Category } from "@prisma/client";
import type { DrillFilters } from "@/features/drills/validation";
import {
  ALL_SUBCATEGORIES,
  CATEGORY_LABELS,
  LEVEL_LABELS,
} from "@/features/drills/labels";
import {
  FilterBadge,
  FOCUS_RING,
  ResultCount,
  TOUCH,
  type CountsPromise,
} from "./FilterBarParts";

interface ActiveFilterBadgesProps {
  filters: DrillFilters;
  sheetFilterCount: number;
  onApply: (patch: Partial<DrillFilters>) => void;
  onClearCategory: () => void;
  onToggleSubcategory: (value: DrillFilters["subcategories"][number]) => void;
  onClearSearch: () => void;
  onClearAll: () => void;
  onFocusBar: () => void;
}

/** Zeile "Aktiv:" unter der Leiste: jeder gesetzte Filter als Marke zum Entfernen */
export function ActiveFilterBadges({
  filters,
  sheetFilterCount,
  onApply,
  onClearCategory,
  onToggleSubcategory,
  onClearSearch,
  onClearAll,
  onFocusBar,
}: ActiveFilterBadgesProps) {
  if (sheetFilterCount === 0 && !filters.search) return null;
  return (
    // Am Handy steht der Suchbegriff schon im Feld, samt X zum Leeren
    <div
      className={`mt-3 flex flex-wrap items-center gap-2 px-1 ${sheetFilterCount > 0 ? "" : "max-md:hidden"}`}
    >
      <span className="text-xs text-slate">Aktiv:</span>
      {filters.category && (
        <FilterBadge
          label={CATEGORY_LABELS[filters.category]}
          onRemove={() => {
            onClearCategory();
            onFocusBar();
          }}
        />
      )}
      {ALL_SUBCATEGORIES.filter(({ value }) =>
        filters.subcategories.includes(value),
      ).map(({ value, label }) => (
        <FilterBadge
          key={value}
          label={label}
          onRemove={() => {
            onToggleSubcategory(value);
            onFocusBar();
          }}
        />
      ))}
      {filters.level && (
        <FilterBadge
          label={LEVEL_LABELS[filters.level]}
          onRemove={() => {
            onApply({ level: undefined });
            onFocusBar();
          }}
        />
      )}
      {filters.favorites && (
        <FilterBadge
          label="Favoriten"
          onRemove={() => {
            onApply({ favorites: false });
            onFocusBar();
          }}
        />
      )}
      {filters.search && (
        <FilterBadge
          label={`„${filters.search}“`}
          onRemove={() => {
            onClearSearch();
            onFocusBar();
          }}
        />
      )}
      <button
        type="button"
        onClick={() => {
          onClearAll();
          onFocusBar();
        }}
        className={`rounded-lg px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-white hover:text-navy ${TOUCH} ${FOCUS_RING}`}
      >
        Alle löschen
      </button>
    </div>
  );
}

interface FilterSheetProps {
  sheetRef: RefObject<HTMLDialogElement | null>;
  onClosed: () => void;
  onClearAll: () => void;
  counts: CountsPromise;
  category?: Category;
  children: ReactNode;
}

/** Natives <dialog>: Focus-Trap, ESC und Rückgabe des Fokus übernimmt der Browser */
export function FilterSheet({
  sheetRef,
  onClosed,
  onClearAll,
  counts,
  category,
  children,
}: FilterSheetProps) {
  return (
    <dialog
      ref={sheetRef}
      id="drill-filter-sheet"
      aria-labelledby="drill-filter-sheet-title"
      onClose={onClosed}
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

        {children}

        {/* Bleibt unten stehen, während der Inhalt scrollt */}
        <div className="sticky bottom-0 -mx-5 flex gap-3 border-t border-neutral/40 bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
          <button
            type="button"
            onClick={onClearAll}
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
              <ResultCount counts={counts} category={category} />
            </Suspense>{" "}
            anzeigen
          </button>
        </div>
      </div>
    </dialog>
  );
}
