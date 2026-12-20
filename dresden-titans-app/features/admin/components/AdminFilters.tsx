"use client";

import { useEffect, useEffectEvent, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

const SEARCH_DEBOUNCE_MS = 350;
// text-base auf dem Handy: Darunter zoomt iOS beim Antippen in die Seite
const FIELD =
  "rounded-xl border border-neutral/80 bg-white px-3 py-2.5 text-base text-navy max-lg:min-h-11 pointer-coarse:min-h-11 outline-none transition-colors focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/40 md:text-sm";

interface AdminFiltersProps<F> {
  label: string;
  searchLabel: string;
  placeholder: string;
  active: F;
  /** Trefferzahl, z. B. "12 Drills" */
  count: string;
  selects: readonly { name: keyof F & string; allLabel: string; options: readonly (readonly [string, string])[] }[];
  /** Prüft Werte wie aus der Adresse, ein leerer Wert heißt: kein Filter */
  parse: (query: Record<string, string>) => F;
  toHref: (filters: F) => string;
}

/** Die Adresse ist die einzige Quelle der Filter, wie in der FilterBar der Bibliothek */
export function AdminFilters<F extends { search: string; page: number }>({
  label,
  searchLabel,
  placeholder,
  active,
  count,
  selects,
  parse,
  toHref,
}: AdminFiltersProps<F>) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filters, setFilters] = useOptimistic(active);
  const [text, setText] = useState(active.search);
  const [seenSearch, setSeenSearch] = useState(active.search);

  // Suche von außen geändert (Zurück-Taste, "Zurücksetzen"): Feld nachziehen
  if (filters.search !== seenSearch) {
    setSeenSearch(filters.search);
    if (text.trim() !== filters.search) setText(filters.search);
  }

  function apply(patch: Partial<F>, mode: "push" | "replace" = "push") {
    const next = { ...filters, search: text.trim(), page: 1, ...patch };
    startTransition(() => {
      setFilters(next);
      router[mode](toHref(next), { scroll: false });
    });
  }

  // replace: Nicht jede Tipp-Pause soll ein Schritt für die Zurück-Taste sein
  const commitSearch = useEffectEvent(() => apply({}, "replace"));
  useEffect(() => {
    if (text.trim() === filters.search) return;
    const timer = setTimeout(() => commitSearch(), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, filters.search]);

  const isFiltered = filters.search || selects.some(({ name }) => filters[name]);

  return (
    <search aria-label={label} aria-busy={isPending} className="mb-4 flex flex-wrap items-center gap-2">
      <input
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={100}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={placeholder}
        aria-label={searchLabel}
        className={`${FIELD} w-full sm:w-64`}
      />
      {selects.map(({ name, allLabel, options }) => (
        <select
          key={name}
          value={String(filters[name] ?? "")}
          onChange={(event) => apply({ [name]: parse({ [name]: event.target.value })[name] } as Partial<F>)}
          aria-label={allLabel}
          className={`${FIELD} max-sm:w-[calc(50%-0.25rem)]`}
        >
          <option value="">{allLabel}</option>
          {options.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      ))}
      {isFiltered && (
        <button
          type="button"
          onClick={() => {
            setText("");
            apply({ search: "", ...Object.fromEntries(selects.map(({ name }) => [name, undefined])) } as Partial<F>);
          }}
          className="rounded-xl px-3 py-2.5 text-sm font-bold text-primary max-lg:min-h-11 pointer-coarse:min-h-11 outline-none hover:text-navy focus-visible:ring-[3px] focus-visible:ring-primary/40"
        >
          Zurücksetzen
        </button>
      )}
      <p role="status" className="ml-auto text-sm tabular-nums text-slate">
        {count}
      </p>
    </search>
  );
}
