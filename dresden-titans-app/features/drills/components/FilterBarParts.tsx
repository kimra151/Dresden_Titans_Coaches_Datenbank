import { use, type ReactNode } from "react";
import { ChevronDown, Heart, LayoutGrid, List, X } from "lucide-react";
import type { Category } from "@prisma/client";
import type { GetCategoryCountsResult } from "@/features/drills/types";
import type { DrillFilters } from "@/features/drills/validation";

export const FOCUS_RING =
  "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";
// 44 px unter lg und bei Touch
export const TOUCH = "max-lg:min-h-11 pointer-coarse:min-h-11";
export const TOUCH_W = "max-lg:min-w-11 pointer-coarse:min-w-11";

export type CountsPromise = Promise<GetCategoryCountsResult>;

/** Treffer einer Kategorie, ohne Kategorie die Summe. null, wenn das Laden fehlschlug. */
function useCount(counts: CountsPromise, category?: Category): number | null {
  const result = use(counts);
  if (!result.success) return null;
  if (category) return result.counts[category] ?? 0;
  return Object.values(result.counts).reduce((sum, count) => sum + count, 0);
}

export function CountBadge({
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

export function ResultCount({
  counts,
  category,
}: {
  counts: CountsPromise;
  category?: Category;
}) {
  const count = useCount(counts, category);
  if (count === null) return "Drills";
  return `${count} ${count === 1 ? "Drill" : "Drills"}`;
}

export function Pill({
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
export function FilterSelect({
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
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">
        {icon}
      </span>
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
      <ChevronDown
        size={14}
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
      />
    </div>
  );
}

export function FilterBadge({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1 rounded-lg border border-cyan/40 bg-white py-1 pl-3 pr-1 text-xs font-bold text-primary max-lg:py-0 max-lg:pr-0 pointer-coarse:py-0 pointer-coarse:pr-0 ${TOUCH}`}
    >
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

export function FavoritesToggle({
  isActive,
  onToggle,
}: {
  isActive: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isActive}
      className={`flex shrink-0 items-center gap-2 self-start rounded-xl border px-4 py-3 text-base font-semibold transition-colors md:text-sm ${TOUCH} ${FOCUS_RING} ${
        isActive
          ? "border-transparent bg-navy text-white"
          : "border-neutral/80 bg-ice/50 text-slate hover:bg-ice hover:text-navy"
      }`}
    >
      <Heart size={16} className={isActive ? "fill-current" : ""} aria-hidden />
      {/* Zwischen md und lg reicht der Platz neben der Suche nur für das Herz */}
      <span className="md:sr-only lg:not-sr-only">Favoriten</span>
    </button>
  );
}

export function ViewToggle({
  view: current,
  onChange,
}: {
  view: DrillFilters["view"];
  onChange: (view: DrillFilters["view"]) => void;
}) {
  return (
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
          onClick={() => onChange(view)}
          aria-label={label}
          aria-pressed={current === view}
          className={`flex items-center justify-center rounded-lg p-2.5 transition-colors ${TOUCH} ${TOUCH_W} ${FOCUS_RING} ${
            current === view
              ? "bg-navy text-white"
              : "text-slate hover:bg-ice hover:text-navy"
          }`}
        >
          <Icon size={16} />
        </button>
      ))}
    </div>
  );
}
