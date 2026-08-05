"use client";

import { useState, useRef, useEffect, useTransition, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, Filter, ChevronDown, Check, Loader2 } from "lucide-react";
import type { Category, Level } from "@prisma/client";
import { ALL_CATEGORIES, ALL_LEVELS, LEVEL_LABELS } from "@/lib/utils/labels";

interface FilterBarProps {
  activeCategory?: Category;
  activeLevel?: Level;
  searchQuery?: string;
}

export function FilterBar({ activeCategory, activeLevel, searchQuery }: FilterBarProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [localSearch, setLocalSearch] = useState(searchQuery || "");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocalSearch(searchQuery || "");
  }, [searchQuery]);

  const updateFilter = useCallback((key: string, value: string | null) => {
    const params = new URLSearchParams(window.location.search);
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  }, [router, startTransition]);

  const handleSearchChange = (value: string) => {
    setLocalSearch(value);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      updateFilter("search", value.trim() || null);
    }, 300);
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
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 mb-8 overflow-visible sticky top-16 z-30">
      <div className="p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row gap-4 justify-between">
          <div className="relative flex-1 group">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#1E5AA8] transition-colors" />
            <input
              type="text"
              placeholder="Drills nach Begriffen oder Zielen durchsuchen..."
              value={localSearch}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-12 pr-10 py-3 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-2xl text-[14px] focus:bg-white focus:border-[#6DB7FF] focus:ring-4 focus:ring-[#6DB7FF]/10 transition-all placeholder:text-slate-400 font-medium outline-none"
            />
            {isPending && (
              <Loader2 size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 animate-spin" />
            )}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-4 text-sm font-medium">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-2 md:pb-0">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mr-2 shrink-0">Filter:</span>
            {ALL_CATEGORIES.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => updateFilter("category", value === "ALL" ? null : value)}
                className={`shrink-0 px-4 py-2 rounded-xl active:scale-95 transition-all text-[13px] font-semibold border ${
                  (activeCategory === value) || (!activeCategory && value === "ALL")
                    ? "bg-[#0B1F3A] text-white border-transparent shadow-md"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="ml-auto relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl active:scale-95 transition-all shrink-0 font-semibold text-[13px] border ${
                isDropdownOpen || activeLevel
                  ? "bg-[#EEF3F8] text-[#1E5AA8] border-[#1E5AA8]/30"
                  : "bg-white text-slate-500 hover:bg-slate-50 hover:text-[#0B1F3A] border-slate-200"
              }`}
            >
              <Filter size={16} />
              {activeLevel ? LEVEL_LABELS[activeLevel] : "Level"}
              <ChevronDown size={16} className={`transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""}`} />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 top-full mt-3 w-56 bg-white border border-slate-200/80 rounded-2xl shadow-xl z-50 p-4 animate-in fade-in zoom-in-95 duration-200">
                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">Schwierigkeitsgrad</h4>
                <div className="flex flex-col gap-1">
                  {ALL_LEVELS.map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => { updateFilter("level", value === "ALL" ? null : value); setIsDropdownOpen(false); }}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-bold transition-colors ${
                        (activeLevel === value) || (!activeLevel && value === "ALL")
                          ? "bg-[#EEF3F8] text-[#1E5AA8]"
                          : "text-slate-600 hover:bg-slate-50 hover:text-[#0B1F3A]"
                      }`}
                    >
                      {label}
                      {((activeLevel === value) || (!activeLevel && value === "ALL")) && <Check size={16} />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
