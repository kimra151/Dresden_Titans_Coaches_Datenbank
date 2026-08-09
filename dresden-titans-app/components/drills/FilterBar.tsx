"use client";

import { useState, useRef, useEffect, useTransition, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X, SlidersHorizontal, ChevronDown, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Category, Level } from "@prisma/client";
import { ALL_CATEGORIES, ALL_LEVELS, LEVEL_LABELS, CATEGORY_LABELS } from "@/lib/utils/labels";

interface FilterBarProps {
  activeCategory?: Category;
  activeLevel?: Level;
  searchQuery?: string;
}

export function FilterBar({ activeCategory, activeLevel, searchQuery }: FilterBarProps) {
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

  const activeFiltersCount = [activeCategory, activeLevel, searchQuery].filter(Boolean).length;

  const updateFilter = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set(key, value);
      else params.delete(key);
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

  return (
    <div className="relative z-40 mb-10">
      {/* Main Filter Bar */}
      <div className="bg-[#13131A]/80 backdrop-blur-xl border border-white/[0.06] rounded-2xl shadow-2xl shadow-black/20 overflow-visible">
        <div className="p-4 flex flex-col gap-4">
          {/* Search + Level Dropdown Row */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            {/* Search Input */}
            <div
              className={`relative flex-1 group transition-all duration-300 ${
                isSearchFocused ? "scale-[1.01]" : ""
              }`}
            >
              <Search
                size={16}
                className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${
                  isSearchFocused ? "text-[#6366F1]" : "text-white/30"
                }`}
              />
              <input
                type="text"
                placeholder="Drills durchsuchen..."
                value={localSearch}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                className="w-full pl-11 pr-10 py-3 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] rounded-xl text-[14px] text-white/90 placeholder:text-white/25 focus:bg-white/[0.05] focus:border-[#6366F1]/40 focus:ring-2 focus:ring-[#6366F1]/10 transition-all font-medium outline-none"
                aria-label="Drills durchsuchen"
              />
              {localSearch && (
                <button
                  onClick={() => handleSearchChange("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors p-1"
                  aria-label="Suche löschen"
                >
                  <X size={14} />
                </button>
              )}
              {isPending && !localSearch && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                  <div className="w-4 h-4 border-2 border-white/20 border-t-[#6366F1] rounded-full animate-spin" />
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
                    ? "bg-[#6366F1]/10 border-[#6366F1]/30 text-[#818CF8]"
                    : "bg-white/[0.03] border-white/[0.08] text-white/50 hover:text-white/80 hover:bg-white/[0.06]"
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
                    className="absolute right-0 top-full mt-2 w-56 bg-[#1A1A23] border border-white/[0.08] rounded-xl shadow-2xl shadow-black/40 z-50 p-2"
                    role="listbox"
                  >
                    <div className="px-3 py-2 text-[10px] font-bold text-white/20 uppercase tracking-widest">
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
                            ? "bg-[#6366F1]/15 text-[#818CF8]"
                            : "text-white/60 hover:bg-white/[0.04] hover:text-white/90"
                        }`}
                        role="option"
                        aria-selected={(activeLevel === value) || (!activeLevel && value === "ALL")}
                      >
                        {label}
                        {((activeLevel === value) || (!activeLevel && value === "ALL")) && (
                          <Check size={14} className="text-[#6366F1]" />
                        )}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
            {ALL_CATEGORIES.map(({ value, label }) => {
              const isActive =
                (activeCategory === value) || (!activeCategory && value === "ALL");
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => updateFilter("category", value === "ALL" ? null : value)}
                  className={`shrink-0 px-4 py-2 rounded-xl text-[12px] font-bold transition-all duration-200 border ${
                    isActive
                      ? "bg-[#6366F1] text-white border-transparent shadow-lg shadow-[#6366F1]/25"
                      : "bg-white/[0.03] border-white/[0.08] text-white/40 hover:text-white/70 hover:bg-white/[0.06] hover:border-white/[0.12]"
                  }`}
                  aria-pressed={isActive}
                >
                  {label}
                </button>
              );
            })}
          </div>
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
            <span className="text-[11px] font-bold text-white/20 uppercase tracking-wider">
              Aktiv:
            </span>
            {activeCategory && activeCategory !== "ALL" && (
              <FilterBadge
                label={CATEGORY_LABELS[activeCategory]}
                onRemove={() => updateFilter("category", null)}
              />
            )}
            {activeLevel && activeLevel !== "ALL" && (
              <FilterBadge
                label={LEVEL_LABELS[activeLevel]}
                onRemove={() => updateFilter("level", null)}
              />
            )}
            {searchQuery && (
              <FilterBadge label={`„${searchQuery}“`} onRemove={() => handleSearchChange("")} />
            )}
            <button
              onClick={clearAllFilters}
              className="text-[11px] font-bold text-[#6366F1] hover:text-[#818CF8] transition-colors ml-1 flex items-center gap-1"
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
      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#6366F1]/10 border border-[#6366F1]/20 rounded-lg text-[11px] font-bold text-[#818CF8]"
    >
      {label}
      <button
        onClick={onRemove}
        className="hover:text-white transition-colors p-0.5"
        aria-label={`Filter ${label} entfernen`}
      >
        <X size={11} />
      </button>
    </motion.span>
  );
}