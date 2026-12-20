"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Search, X } from "lucide-react";

const SEARCH_DEBOUNCE_MS = 350;

interface ResourceSearchProps {
  /** Zuletzt abgeschickter Suchtext, auch wenn der Server noch nicht geantwortet hat */
  search: string;
  isPending: boolean;
  onSearch: (search: string, mode: "push" | "replace") => void;
}

/** Suchfeld. Der Text wandert über ResourceFilterBar in die Adresse. */
export function ResourceSearch({ search, isPending, onSearch }: ResourceSearchProps) {
  const [text, setText] = useState(search);
  const [seenSearch, setSeenSearch] = useState(search);

  // Von außen geändert (Zurück-Taste, „Filter zurücksetzen“): Feld nachziehen
  if (search !== seenSearch) {
    setSeenSearch(search);
    if (text.trim() !== search) setText(search);
  }

  // replace: Nicht jede Tipp-Pause soll ein Schritt für die Zurück-Taste sein
  const commit = useEffectEvent(() => onSearch(text.trim(), "replace"));
  useEffect(() => {
    if (text.trim() === search) return;
    const timer = setTimeout(commit, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, search]);

  return (
    <form
      role="search"
      aria-busy={isPending}
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(text.trim(), "push");
      }}
      className="relative"
    >
      <Search size={18} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate" />
      <input
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label="Suche"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={100}
        placeholder="Titel, Beschreibung oder Quelle suchen"
        className="min-h-11 w-full rounded-xl border border-neutral bg-white py-3 pl-11 pr-12 text-base text-navy outline-none placeholder:text-slate/70 focus:border-primary focus:ring-[3px] focus:ring-primary/20 md:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <button
          type="button"
          aria-label="Suche leeren"
          onClick={() => {
            setText("");
            onSearch("", "push");
          }}
          className="absolute right-1 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-slate outline-none hover:text-navy focus-visible:ring-[3px] focus-visible:ring-primary/40"
        >
          <X size={18} aria-hidden />
        </button>
      )}
    </form>
  );
}
