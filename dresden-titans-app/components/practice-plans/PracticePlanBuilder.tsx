"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Clock, GripVertical, Trash2, Plus, Save,
  ChevronDown, ChevronUp, Printer, X, Play
} from "lucide-react";
import { updatePracticePlan } from "@/lib/actions/practice-plans";
import { DrillPickerModal } from "./DrillPickerModal";
import { PlanPrintView } from "./PlanPrintView";
import type { DrillListItem } from "@/lib/types/drill";

// ═══════════════════════════════════════════════════════════════
// TYPEN
// ═══════════════════════════════════════════════════════════════

interface PlanItem {
  id: string;
  drillId?: string | null;
  customTitle?: string;
  customSetup?: string;
  customCues?: string;
  duration: number;
  order: number;
  drill?: DrillListItem | null;
}

interface PracticePlanBuilderProps {
  planId: string;
  initialData: {
    title: string;
    team?: string | null;
    date?: Date | null;
    playerCount?: string | null;
    courtCount?: string | null;
    duration?: string | null;
    theme?: string | null;
    items: PlanItem[];
  };
}

// ═══════════════════════════════════════════════════════════════
// HELPER: Zeit berechnen
// ═══════════════════════════════════════════════════════════════
function calculateTimes(items: PlanItem[], startTime: string = "18:00") {
  const [startH, startM] = startTime.split(":").map(Number);
  let currentMin = startH * 60 + startM;

  return items.map((item) => {
    const fromH = Math.floor(currentMin / 60);
    const fromM = currentMin % 60;
    const from = `${String(fromH).padStart(2, "0")}:${String(fromM).padStart(2, "0")}`;
    currentMin += item.duration;
    const toH = Math.floor(currentMin / 60);
    const toM = currentMin % 60;
    const to = `${String(toH).padStart(2, "0")}:${String(toM).padStart(2, "0")}`;
    return { ...item, timeFrom: from, timeTo: to };
  });
}

// ═══════════════════════════════════════════════════════════════
// HAUPTKOMPONENTE
// ═══════════════════════════════════════════════════════════════

export function PracticePlanBuilder({ planId, initialData }: PracticePlanBuilderProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialData.title);
  const [team, setTeam] = useState(initialData.team || "");
  const [date, setDate] = useState(
    initialData.date ? initialData.date.toISOString().split("T")[0] : ""
  );
  const [playerCount, setPlayerCount] = useState(initialData.playerCount || "");
  const [courtCount, setCourtCount] = useState(initialData.courtCount || "");
  const [planDuration, setPlanDuration] = useState(initialData.duration || "");
  const [theme, setTheme] = useState(initialData.theme || "");
  const [items, setItems] = useState<PlanItem[]>(initialData.items);
  const [isSaving, setIsSaving] = useState(false);
  const [showPrint, setShowPrint] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const itemsWithTime = calculateTimes(items);
  const totalMinutes = items.reduce((acc, item) => acc + item.duration, 0);

  // ═══════════════════════════════════════════════════════════════
  // DRAG & DROP – NUR REORDERING
  // ═══════════════════════════════════════════════════════════════
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setItems((items) => {
      const oldIndex = items.findIndex((item) => item.id === active.id);
      const newIndex = items.findIndex((item) => item.id === over.id);
      const reordered = arrayMove(items, oldIndex, newIndex);
      return reordered.map((item, idx) => ({ ...item, order: idx }));
    });
  }, []);

  // ═══════════════════════════════════════════════════════════════
  // DRILL HINZUFÜGEN (aus Modal)
  // ═══════════════════════════════════════════════════════════════
  const addDrill = (drill: DrillListItem) => {
    const newItem: PlanItem = {
      id: `drill-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      drillId: drill.id,
      duration: parseInt(drill.duration) || 10,
      order: items.length,
      drill,
    };
    setItems((prev) => [...prev, newItem]);
  };

  // ═══════════════════════════════════════════════════════════════
  // MANUELLE ÜBUNG HINZUFÜGEN
  // ═══════════════════════════════════════════════════════════════
  const addCustomItem = () => {
    const newItem: PlanItem = {
      id: `custom-${Date.now()}`,
      customTitle: "Neue Übung",
      customSetup: "",
      customCues: "",
      duration: 10,
      order: items.length,
      drill: null,
    };
    setItems((prev) => [...prev, newItem]);
  };

  // ═══════════════════════════════════════════════════════════════
  // ITEM OPERATIONEN
  // ═══════════════════════════════════════════════════════════════
  const removeItem = (id: string) => {
    setItems((prev) =>
      prev.filter((item) => item.id !== id).map((item, idx) => ({ ...item, order: idx }))
    );
  };

  const updateItemDuration = (id: string, duration: number) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, duration } : item)));
  };

  const updateItemField = (id: string, field: "customTitle" | "customSetup" | "customCues", value: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  // ═══════════════════════════════════════════════════════════════
  // SPEICHERN
  // ═══════════════════════════════════════════════════════════════
   const handleSave = async () => {
    setIsSaving(true);
    
    const result = await updatePracticePlan(planId, {
      title,
      team: team || undefined,
      // FIX: Datum als ISO-String senden, nicht als Date-Objekt!
      // Das verhindert die "items not stringified" Warnung.
      date: date ? new Date(date).toISOString() : undefined, 
      playerCount: playerCount || undefined,
      courtCount: courtCount || undefined,
      duration: planDuration || undefined,
      theme: theme || undefined,
      items: items.map((item) => ({
        id: item.id.startsWith("new-") || item.id.startsWith("custom-") ? undefined : item.id,
        drillId: item.drillId,
        customTitle: item.customTitle,
        customSetup: item.customSetup,
        customCues: item.customCues,
        duration: Number(item.duration),
        order: item.order,
      })),
    });
    
    setIsSaving(false);
    if (result.success) {
      router.refresh();
    }
  };

  // ═══════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════
  return (
    <div className="max-w-[1400px] mx-auto pb-16 px-4 sm:px-6">
      {/* Header */}
      <div className="mb-6 mt-2 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex-1">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full text-2xl font-montserrat font-bold text-[#0B1F3A] bg-transparent border-b-2 border-transparent hover:border-slate-200 focus:border-[#1E5AA8] focus:outline-none transition-colors pb-1"
            placeholder="Trainingsplan Titel..."
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowPrint(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-[13px] hover:bg-slate-50 hover:border-slate-300 transition-all"
          >
            <Printer size={16} /> Drucken / PDF
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#1E5AA8] disabled:opacity-50 text-white rounded-xl font-bold text-[13px] transition-all shadow-lg shadow-[#0B1F3A]/20 active:scale-95"
          >
            {isSaving ? <Clock size={16} className="animate-spin" /> : <Save size={16} />}
            Speichern
          </button>
        </div>
      </div>

      {/* Meta Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 mb-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <MetaField label="Team" value={team} onChange={setTeam} placeholder="U12a" />
          <MetaField label="Datum" value={date} onChange={setDate} type="date" />
          <MetaField label="Spieler" value={playerCount} onChange={setPlayerCount} placeholder="ca 10-16" />
          <MetaField label="Felder" value={courtCount} onChange={setCourtCount} placeholder="1" />
          <MetaField label="Zeit" value={planDuration} onChange={setPlanDuration} placeholder="90+30" />
          <MetaField label="Thema" value={theme} onChange={setTheme} placeholder="Pässe, Finishes..." />
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() => setShowPicker(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#1E5AA8] hover:bg-[#0B1F3A] text-white rounded-xl font-bold text-[13px] transition-all shadow-md shadow-[#1E5AA8]/20 active:scale-95"
        >
          <Plus size={16} /> Drill hinzufügen
        </button>
        <button
          onClick={addCustomItem}
          className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-[13px] hover:bg-slate-50 hover:border-slate-300 transition-all"
        >
          <Plus size={16} /> Manuelle Übung
        </button>
        <div className="ml-auto text-[13px] font-bold text-slate-500">
          Gesamt: <span className="text-[#0B1F3A]">{Math.floor(totalMinutes / 60)}h {totalMinutes % 60}min</span>
          <span className="text-slate-300 mx-2">|</span>
          {items.length} {items.length === 1 ? "Item" : "Items"}
        </div>
      </div>

      {/* Timeline */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {/* Table Header */}
          <div className="grid grid-cols-[100px_1fr_1fr_1fr_80px] gap-4 px-6 py-3 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
            <span>Zeit</span>
            <span>Spiel / Drill / Was</span>
            <span>Aufbau / FHI / Wie</span>
            <span>Cues, TPs / Wofür</span>
            <span className="text-right">Min</span>
          </div>

          <SortableContext
            items={items.map((i) => i.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="divide-y divide-slate-100">
              {itemsWithTime.map((item) => (
                <SortablePlanItem
                  key={item.id}
                  item={item}
                  isExpanded={expandedItem === item.id}
                  onToggle={() => setExpandedItem(expandedItem === item.id ? null : item.id)}
                  onRemove={() => removeItem(item.id)}
                  onUpdateDuration={(d) => updateItemDuration(item.id, d)}
                  onUpdateField={(f, v) => updateItemField(item.id, f, v)}
                />
              ))}
            </div>
          </SortableContext>

          {items.length === 0 && (
            <div className="py-16 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Plus size={24} className="text-slate-300" />
              </div>
              <p className="text-[14px] font-bold text-slate-500 mb-1">Noch keine Übungen</p>
              <p className="text-[12px] text-slate-400 mb-4">Füge Drills aus deiner Library hinzu</p>
              <button
                onClick={() => setShowPicker(true)}
                className="px-5 py-2.5 bg-[#1E5AA8] text-white rounded-xl font-bold text-[13px] hover:bg-[#0B1F3A] transition-all"
              >
                Drill hinzufügen
              </button>
            </div>
          )}
        </div>
      </DndContext>

      {/* Drill Picker Modal */}
      {showPicker && (
        <DrillPickerModal
          onClose={() => setShowPicker(false)}
          onAddDrill={addDrill}
          existingDrillIds={items.filter((i) => i.drillId).map((i) => i.drillId!)}
        />
      )}

      {/* Print View */}
      {showPrint && (
        <PlanPrintView
          plan={{
            title,
            team,
            date,
            playerCount,
            courtCount,
            duration: planDuration,
            theme,
            items: itemsWithTime.map(item => ({
              ...item,
              drill: item.drill ? {
                ...item.drill,
                objective: item.drill.objective ?? undefined,
                execution: item.drill.execution ?? undefined,
                keyPoints: item.drill.keyPoints ?? undefined,
              } : null,
            })),
          }}
          onClose={() => setShowPrint(false)}
        />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SORTABLE ITEM
// ═══════════════════════════════════════════════════════════════

function SortablePlanItem({
  item,
  isExpanded,
  onToggle,
  onRemove,
  onUpdateDuration,
  onUpdateField,
}: {
  item: PlanItem & { timeFrom: string; timeTo: string };
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  onUpdateDuration: (d: number) => void;
  onUpdateField: (f: "customTitle" | "customSetup" | "customCues", v: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    position: isDragging ? ("relative" as const) : undefined,
  };

  const displayTitle = item.drill?.title || item.customTitle || "Unbenannt";
  const displaySetup = item.customSetup || item.drill?.execution?.join("") || "";
  const displayCues = item.customCues || item.drill?.keyPoints?.join("") || item.drill?.objective || "";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group grid grid-cols-[100px_1fr_1fr_1fr_80px] gap-4 px-6 py-3 hover:bg-slate-50/50 transition-colors items-start ${
        isDragging ? "opacity-60 bg-white shadow-lg rounded-xl" : ""
      }`}
    >
      {/* Zeit */}
      <div className="flex items-center gap-2">
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 transition-colors p-1 -ml-1"
        >
          <GripVertical size={16} />
        </div>
        <div className="text-[13px] font-bold text-[#0B1F3A]">
          <span className="text-[#1E5AA8]">{item.timeFrom}</span>
          <span className="text-slate-300 mx-1">–</span>
          <span>{item.timeTo}</span>
        </div>
      </div>

      {/* Was */}
      <div className="min-w-0">
        {item.drill ? (
          <div>
            <p className="text-[14px] font-bold text-[#0B1F3A] truncate">{displayTitle}</p>
            {item.drill.category && (
              <p className="text-[10px] font-bold text-[#1E5AA8] uppercase tracking-widest mt-0.5">
                {item.drill.category}
              </p>
            )}
          </div>
        ) : (
          <input
            type="text"
            value={item.customTitle || ""}
            onChange={(e) => onUpdateField("customTitle", e.target.value)}
            className="w-full text-[14px] font-bold text-[#0B1F3A] bg-transparent border-b border-transparent hover:border-slate-200 focus:border-[#1E5AA8] focus:outline-none"
            placeholder="Titel der Übung..."
          />
        )}
      </div>

      {/* Wie */}
      <div className="min-w-0">
        {isExpanded || !item.drill ? (
          <textarea
            value={displaySetup}
            onChange={(e) => onUpdateField("customSetup", e.target.value)}
            rows={isExpanded ? 4 : 2}
            className="w-full text-[13px] text-slate-600 bg-transparent border border-slate-200 rounded-lg p-2 focus:border-[#1E5AA8] focus:outline-none resize-none"
            placeholder="Aufbau, Feldgröße, Regeln..."
          />
        ) : (
          <p className="text-[13px] text-slate-600 line-clamp-2 whitespace-pre-line">{displaySetup}</p>
        )}
      </div>

      {/* Wofür */}
      <div className="min-w-0">
        {isExpanded || !item.drill ? (
          <textarea
            value={displayCues}
            onChange={(e) => onUpdateField("customCues", e.target.value)}
            rows={isExpanded ? 4 : 2}
            className="w-full text-[13px] text-slate-600 bg-transparent border border-slate-200 rounded-lg p-2 focus:border-[#1E5AA8] focus:outline-none resize-none"
            placeholder="Coaching Points, Cues..."
          />
        ) : (
          <p className="text-[13px] text-slate-600 line-clamp-2 whitespace-pre-line">{displayCues}</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-1">
        <input
          type="number"
          value={item.duration}
          onChange={(e) => onUpdateDuration(Number(e.target.value))}
          className="w-12 text-[13px] font-bold text-[#0B1F3A] text-center bg-slate-50 border border-slate-200 rounded-lg py-1 focus:border-[#1E5AA8] focus:outline-none"
          min={1}
        />
        <button
          onClick={onToggle}
          className="p-1.5 rounded-lg text-slate-300 hover:text-[#1E5AA8] hover:bg-[#EEF3F8] transition-colors"
          title={isExpanded ? "Einklappen" : "Erweitern"}
        >
          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        <button
          onClick={onRemove}
          className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
          title="Entfernen"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// META FIELD
// ═══════════════════════════════════════════════════════════════

function MetaField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[13px] font-medium text-[#0B1F3A] focus:bg-white focus:border-[#6DB7FF] focus:ring-2 focus:ring-[#6DB7FF]/10 focus:outline-none transition-all"
      />
    </div>
  );
}
