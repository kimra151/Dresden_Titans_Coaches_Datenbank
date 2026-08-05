"use client";

import { useState, useEffect } from "react";
import { X, Search, Plus, Clock, Loader2 } from "lucide-react";
import Image from "next/image";
import { getDrills } from "@/lib/actions/drills";
import { CATEGORY_LABELS, LEVEL_LABELS } from "@/lib/utils/labels";
import type { Category, Level } from "@prisma/client";
import type { DrillListItem } from "@/lib/types/drill"; 

const PLACEHOLDER = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='%23f1f5f9'/%3E%3C/svg%3E`;

interface DrillPickerModalProps {
  onClose: () => void;
  onAddDrill: (drill: DrillListItem) => void;
  existingDrillIds: string[];
}

export function DrillPickerModal({ onClose, onAddDrill, existingDrillIds }: DrillPickerModalProps) {
  const [drills, setDrills] = useState<DrillListItem[]>([]);
  const [filtered, setFiltered] = useState<DrillListItem[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Category | "ALL">("ALL");
  const [level, setLevel] = useState<Level | "ALL">("ALL");
  const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
    const loadDrills = async () => {
      try {
        console.log("🔍 Lade Drills für Modal...");
        
        // FIX: limit auf 50 gesetzt (oft ist in Zod max 50 definiert)
        const result = await getDrills({ page: 1, limit: 50 });
        
        if (result.success && result.data) {
          console.log(`✅ ${result.data.drills.length} Drills geladen.`);
          setDrills(result.data.drills);
          setFiltered(result.data.drills);
        } else {
          // Hier sehen wir den genauen Fehler, falls es immer noch knallt
          console.error("❌ Server hat Fehler zurückgegeben:", result.error);
        }
      } catch (err) {
        console.error("💥 Fehler beim Aufruf der Server Action:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadDrills();
  }, []);

  useEffect(() => {
    let result = drills;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.objective?.toLowerCase().includes(q)
      );
    }
    if (category !== "ALL") result = result.filter((d) => d.category === category);
    if (level !== "ALL") result = result.filter((d) => d.level === level);
    setFiltered(result);
  }, [search, category, level, drills]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const categories: { value: Category | "ALL"; label: string }[] = [
    { value: "ALL", label: "Alle" },
    { value: "SHOOTING", label: "Shooting" },
    { value: "FINISHING", label: "Finishing" },
    { value: "BALLHANDLING", label: "Ballhandling" },
    { value: "DEFENSE", label: "Defense" },
    { value: "ATHLETICS", label: "Athletik" },
    { value: "TEAM_OFFENSE", label: "Team Offense" },
    { value: "TEAM_DEFENSE", label: "Team Defense" },
  ];

  const levels: { value: Level | "ALL"; label: string }[] = [
    { value: "ALL", label: "Alle Level" },
    { value: "U10_U12", label: "U10/U12" },
    { value: "U13_U14", label: "U13/U14" },
    { value: "JBBL", label: "JBBL" },
    { value: "NBBL", label: "NBBL" },
    { value: "PRO", label: "Pro" },
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-8">
      <div className="absolute inset-0 bg-[#0B1F3A]/60 animate-in fade-in duration-200" onClick={onClose} />

      <div className="relative w-full max-w-4xl h-[80vh] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-bold text-[16px] text-[#0B1F3A]">Drill auswählen</h3>
            <p className="text-[12px] text-slate-400 mt-0.5">{filtered.length} Drills verfügbar</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 hover:text-[#0B1F3A] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-6 py-3 border-b border-slate-100 space-y-3 shrink-0">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Drills suchen..."
              autoFocus
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[14px] focus:bg-white focus:border-[#6DB7FF] focus:outline-none transition-all"
            />
          </div>
          
          {/* Category Filter */}
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {categories.map((c) => (
              <button
                key={c.value}
                onClick={() => setCategory(c.value)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-[12px] font-bold transition-all ${
                  category === c.value
                    ? "bg-[#0B1F3A] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Level Filter */}
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {levels.map((l) => (
              <button
                key={l.value}
                onClick={() => setLevel(l.value)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-[12px] font-bold transition-all ${
                  level === l.value
                    ? "bg-[#1E5AA8] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Drill Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 size={24} className="text-slate-400 animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <Search size={32} className="mb-2 opacity-50" />
              <p className="text-[14px] font-medium">Keine Drills gefunden</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filtered.map((drill) => {
                const isAdded = existingDrillIds.includes(drill.id);
                return (
                  <button
                    key={drill.id}
                    onClick={() => {
                      if (!isAdded) {
                        onAddDrill(drill);
                        onClose();
                      }
                    }}
                    disabled={isAdded}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                      isAdded
                        ? "border-slate-100 bg-slate-50 opacity-50 cursor-not-allowed"
                        : "border-slate-200 bg-white hover:border-[#1E5AA8]/30 hover:shadow-sm"
                    }`}
                  >
                    <div className="relative w-16 h-12 rounded-lg overflow-hidden bg-slate-900 shrink-0">
                      <Image
                        src={drill.posterImage || PLACEHOLDER}
                        alt={drill.title}
                        fill
                        sizes="64px"
                        className="object-cover"
                        unoptimized={drill.posterImage?.startsWith("http")}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold text-[#0B1F3A] truncate">{drill.title}</p>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 font-medium">
                        <span className="text-[#1E5AA8] font-bold">{CATEGORY_LABELS[drill.category]}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300" />
                        <span className="flex items-center gap-0.5"><Clock size={10} /> {drill.duration}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300" />
                        <span>{LEVEL_LABELS[drill.level]}</span>
                      </div>
                    </div>
                    {isAdded ? (
                      <span className="text-[11px] font-bold text-emerald-600 shrink-0">Hinzugefügt</span>
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-[#EEF3F8] flex items-center justify-center text-[#1E5AA8] shrink-0">
                        <Plus size={16} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}