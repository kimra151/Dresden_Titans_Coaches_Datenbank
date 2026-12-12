"use client";

import { useState, useRef, useEffect, useTransition, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X, SlidersHorizontal, ChevronDown, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Category, Level } from "@prisma/client";
import { ALL_CATEGORIES, ALL_LEVELS, LEVEL_LABELS, CATEGORY_LABELS, ALL_SUBCATEGORIES } from "@/lib/utils/labels";

interface FilterBarProps {
  activeCategory?: Category;
  activeLevel?: Level;
  activeSubcategories?: string[]; // NEU: Jetzt ein Array für Multi-Select
  searchQuery?: string;
}

export function FilterBar({ 
  activeCategory, 
  activeLevel, 
  activeSubcategories = [], 
  searchQuery 
}: FilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [localSearch, setLocalSearch] = useState(searchQuery || "");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocalSearch(searchQuery || "");
  }, [searchQuery]);

  // Zählt alle aktiven Filter (inkl. Multi-Subfilter)
  const activeFiltersCount = [
    activeCategory, 
    activeLevel, 
    searchQuery, 
    ...(activeSubcategories.length > 0 ? [true] : [])
  ].filter(Boolean).length;

  const updateFilter = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set(key, value);
      else params.delete(key);
      
      if (key === "category" && !value) {
        params.delete("subcategory");
      }
      
      params.delete("page");

      startTransition(() => {
        router.push(`?${params.toString()}`, { scroll: false });
      });
    },
    [router, searchParams, startTransition]
  );

  // NEU: Multi-Select Logik für Subcategories
  const toggleSubcategory = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      const current = params.get("subcategory")?.split(",").filter(Boolean) || [];
      
      let newValues: string[];
      if (current.includes(value)) {
        // Wegklicken (entfernen)
        newValues = current.filter(v => v !== value);
      } else {
        // Anklicken (hinzufügen)
        newValues = [...current, value];
      }

      if (newValues.length > 0) {
        params.set("subcategory", newValues.join(","));
      } else {
        params.delete("subcategory");
      }
      
      params.delete("page");

      startTransition(() => {
        router.push(`?${params.toString()}`, { scroll: false });
      });
    },
    [router, searchParams, startTransition]
  );

  const handleSearchChange = (value: string) => {
    setLocalSearch(value);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      updateFilter("search", value.trim() || null);
    }, 350);
  };

  const clearAllFilters = () => {
    setLocalSearch("");
    const params = new URLSearchParams(searchParams.toString());
    params.delete("category");
    params.delete("subcategory");
    params.delete("level");
    params.delete("search");
    params.delete("page");

    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const showSubcategories = activeCategory;

  return (
    <div className="relative z-40 mb-10">
      {/* Main Filter Bar */}
      <div className="bg-white border border-neutral/60 rounded-2xl shadow-lg shadow-navy/5 overflow-visible">
        <div className="p-4 flex flex-col gap-4">
          {/* Search + Level Dropdown Row */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            {/* Search Input */}
            <div className={`relative flex-1 group transition-all duration-300 ${isSearchFocused ? "scale-[1.01]" : ""}`}>
              <Search
                size={16}
                className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${
                  isSearchFocused ? "text-primary" : "text-muted"
                }`}
              />
              <input
                type="text"
                placeholder="Drills durchsuchen..."
                value={localSearch}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                className="w-full pl-11 pr-10 py-3 bg-ice/50 hover:bg-ice border border-neutral/80 rounded-xl text-sm text-navy placeholder:text-muted/50 focus:bg-white focus:border-primary/50 focus:ring-[3px] focus:ring-primary/10 transition-all font-medium outline-none"
                aria-label="Drills durchsuchen"
              />
              {localSearch && (
                <button
                  onClick={() => handleSearchChange("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy transition-colors p-1"
                  aria-label="Suche löschen"
                >
                  <X size={14} />
                </button>
              )}
              {isPending && !localSearch && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                  <div className="w-4 h-4 border-2 border-neutral border-t-primary rounded-full animate-spin" />
                </div>
              )}
            </div>

            {/* Level Dropdown */}
            <div className="relative shrink-0" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className={`flex items-center gap-2 px-4 py-3 rounded-xl transition-all duration-200 border text-[13px] font-semibold min-w-[140px] justify-between ${
                  isDropdownOpen || activeLevel
                    ? "bg-ice border-primary/30 text-primary"
                    : "bg-ice/50 border-neutral/80 text-muted hover:text-slate hover:bg-ice"
                }`}
                aria-expanded={isDropdownOpen}
                aria-haspopup="listbox"
              >
                <span className="flex items-center gap-2">
                  <SlidersHorizontal size={15} />
                  {activeLevel ? LEVEL_LABELS[activeLevel] : "Level"}
                </span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""}`}
                />
              </button>

              <AnimatePresence>
                {isDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className="absolute right-0 top-full mt-2 w-56 bg-white border border-neutral/60 rounded-xl shadow-xl shadow-navy/10 z-50 p-2"
                    role="listbox"
                  >
                    <div className="px-3 py-2 text-[10px] font-bold text-muted uppercase tracking-widest">
                      Schwierigkeitsgrad
                    </div>
                    {ALL_LEVELS.map(({ value, label }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          updateFilter("level", value === "ALL" ? null : value);
                          setIsDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-semibold transition-colors ${
                          (activeLevel === value) || (!activeLevel && value === "ALL")
                            ? "bg-ice text-primary"
                            : "text-slate hover:bg-ice/50 hover:text-navy"
                        }`}
                        role="option"
                        aria-selected={(activeLevel === value) || (!activeLevel && value === "ALL")}
                      >
                        {label}
                        {((activeLevel === value) || (!activeLevel && value === "ALL")) && (
                          <Check size={14} className="text-primary" />
                        )}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Hauptkategorie Pills */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
            {ALL_CATEGORIES.map(({ value, label }) => {
              const isActive = (activeCategory === value) || (!activeCategory && value === "ALL");
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => updateFilter("category", value === "ALL" ? null : value)}
                  className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 border ${
                    isActive
                      ? "bg-navy text-white border-transparent shadow-md shadow-navy/15"
                      : "bg-ice/50 border-neutral/80 text-muted hover:text-slate hover:bg-ice hover:border-primary/30"
                  }`}
                  aria-pressed={isActive}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Taktische Spielformen (Multi-Select) */}
          <AnimatePresence>
            {showSubcategories && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1 pt-2 border-t border-neutral/40">
                  <span className="text-[10px] font-bold text-muted uppercase tracking-widest mr-1 pl-1 shrink-0">
                    Spielform:
                  </span>
                  {ALL_SUBCATEGORIES.map(({ value, label }) => {
                    // Prüft, ob der Wert im Array der aktiven Subkategorien ist
                    const isActive = activeSubcategories.includes(value);
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => toggleSubcategory(value)}
                        className={`shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all duration-200 border ${
                          isActive
                            ? "bg-cyan text-navy border-transparent shadow-sm shadow-cyan/20"
                            : "bg-white border-neutral/80 text-slate hover:text-navy hover:border-primary/40 hover:bg-ice/50"
                        }`}
                        aria-pressed={isActive}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>

      {/* Active Filter Badges */}
      <AnimatePresence>
        {activeFiltersCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-2 mt-3 px-1 flex-wrap"
          >
            <span className="text-[11px] font-bold text-muted uppercase tracking-wider">
              Aktiv:
            </span>
            {activeCategory && (
              <FilterBadge
                label={CATEGORY_LABELS[activeCategory as Category]}
                onRemove={() => updateFilter("category", null)}
              />
            )}
            
            {/* Rendert JEDEN aktiven Subfilter als eigenes Badge */}
            {activeSubcategories.map((sub) => (
              <FilterBadge
                key={sub}
                label={ALL_SUBCATEGORIES.find(s => s.value === sub)?.label || sub}
                onRemove={() => toggleSubcategory(sub)}
              />
            ))}

            {activeLevel && activeLevel !== "ALL" && (
              <FilterBadge
                label={LEVEL_LABELS[activeLevel]}
                onRemove={() => updateFilter("level", null)}
              />
            )}
            
            {/* Suchbadage robust eingebaut */}
            {searchQuery && (
              <FilterBadge 
                label={`„${searchQuery}“`} 
                onRemove={() => {
                  setLocalSearch("");
                  updateFilter("search", null);
                }} 
              />
            )}
            
            <button
              onClick={clearAllFilters}
              className="text-[11px] font-bold text-primary hover:text-navy transition-colors ml-1 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-ice"
            >
              <X size={12} />
              Alle löschen
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterBadge({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <motion.span
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.8, opacity: 0 }}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-ice border border-cyan/40 rounded-lg text-[11px] font-bold text-primary"
    >
      {label}
      <button
        onClick={onRemove}
        className="hover:text-navy transition-colors p-0.5"
        aria-label={`Filter ${label} entfernen`}
      >
        <X size={11} />
      </button>
    </motion.span>
  );
}