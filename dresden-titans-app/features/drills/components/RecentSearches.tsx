"use client";

import { useState } from "react";
import { History } from "lucide-react";
import { clearRecentSearches, getRecentSearches } from "@/features/drills/recent-searches";

const ITEM =
  "min-h-11 rounded-lg px-3 py-2.5 text-left text-sm font-semibold outline-none transition-colors hover:bg-ice focus-visible:ring-[3px] focus-visible:ring-primary/40";

/** Letzte Suchen unter dem leeren Suchfeld. Erscheint erst beim Antippen, also nie beim Rendern auf dem Server. */
export function RecentSearches({ onSelect, onClear }: { onSelect: (search: string) => void; onClear: () => void }) {
  const [searches, setSearches] = useState(getRecentSearches);
  if (searches.length === 0) return null;

  return (
    <div
      role="group"
      aria-label="Letzte Suchen"
      // Safari gibt angeklickten Knöpfen keinen Fokus. Ohne das schließt die Liste vor dem Klick.
      onMouseDown={(event) => event.preventDefault()}
      className="absolute inset-x-0 top-full z-20 mt-2 flex flex-col rounded-xl border border-neutral/60 bg-white p-2 shadow-lg shadow-navy/10"
    >
      {searches.map((search) => (
        <button
          key={search}
          type="button"
          onClick={() => onSelect(search)}
          className={`flex items-center gap-3 text-navy ${ITEM}`}
        >
          <History size={14} className="shrink-0 text-slate" aria-hidden />
          <span className="truncate">{search}</span>
        </button>
      ))}
      <button
        type="button"
        onClick={() => {
          clearRecentSearches();
          setSearches([]);
          onClear();
        }}
        className={`text-slate ${ITEM}`}
      >
        Verlauf löschen
      </button>
    </div>
  );
}
