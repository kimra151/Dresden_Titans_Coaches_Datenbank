"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, ChevronDown, GripVertical, Trash2 } from "lucide-react";
import type { PlanDetail } from "@/features/practice-plans/actions/practice-plans";
import { planItemText } from "@/features/practice-plans/training-plan";
import { CATEGORY_LABELS } from "@/features/drills/labels";
import { FIELD, FOCUS_RING, ICON_BUTTON } from "./styles";

export type PlanItem = PlanDetail["items"][number];

interface PlanItemCardProps {
  item: PlanItem & { from: string; to: string };
  isExpanded: boolean;
  onToggle: () => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
  isFirst: boolean;
  isLast: boolean;
  onChange: (changes: Partial<PlanItem>) => void;
}

export function PlanItemCard({ item, isExpanded, onToggle, onRemove, onMove, isFirst, isLast, onChange }: PlanItemCardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    attributes: { roleDescription: "sortierbar" },
  });
  const { drill } = item;
  const text = planItemText(item);
  const name = text.title || "Übung ohne Titel";
  const original = planItemText({ ...item, customSetup: null, customCues: null });

  /** Leer oder unverändert heißt: wie im Drill. Erst beim Verlassen, sonst käme der Text beim Löschen sofort zurück. */
  const normalize = (value: string, fallback: string) => (value.trim() && value !== fallback ? value : null);

  return (
    <li
      ref={setNodeRef}
      // x: 0, weil sich eine Liste nur nach oben und unten sortieren lässt
      style={{ transform: CSS.Translate.toString(transform && { ...transform, x: 0 }), transition }}
      className={`rounded-2xl border bg-white p-3 ${isDragging ? "relative z-10 border-primary shadow-lg" : "border-neutral/60"}`}
    >
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1 sm:flex-nowrap sm:gap-x-3">
        {/* touch-none nur am Griff, damit die Seite am Handy sonst normal scrollt */}
        <button
          type="button"
          ref={setActivatorNodeRef}
          aria-label={`${name} verschieben`}
          title="Verschieben"
          {...attributes}
          {...listeners}
          className={`${ICON_BUTTON} cursor-grab touch-none active:cursor-grabbing`}
        >
          <GripVertical size={18} aria-hidden />
        </button>

        <p className="shrink-0 text-sm font-bold tabular-nums">
          <span className="text-primary">{item.from}</span>
          <span className="max-sm:hidden"> – {item.to}</span>
        </p>

        <div className="order-last w-full min-w-0 px-2 sm:order-none sm:w-auto sm:flex-1 sm:px-0">
          {drill ? (
            <>
              <h3 className="break-words text-base font-bold">{name}</h3>
              <p className="text-xs text-slate">{CATEGORY_LABELS[drill.category]}</p>
            </>
          ) : (
            <input
              value={item.customTitle ?? ""}
              onChange={(event) => onChange({ customTitle: event.target.value })}
              maxLength={120}
              aria-label="Titel der Übung"
              placeholder="Titel der Übung, z. B. Trinkpause"
              className={`font-bold ${FIELD}`}
            />
          )}
        </div>

        <label className="ml-auto flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate">
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={240}
            value={item.duration || ""}
            onChange={(event) => onChange({ duration: Math.min(240, Math.max(0, Math.round(Number(event.target.value)))) })}
            aria-label={`Dauer von ${name} in Minuten`}
            className={`min-h-11 w-16 rounded-lg border border-neutral bg-white px-2 text-center text-base font-bold text-navy md:text-sm ${FOCUS_RING}`}
          />
          <span aria-hidden>Min</span>
        </label>

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          aria-label={`Aufbau und Coaching Points von ${name}`}
          title="Aufbau und Coaching Points"
          className={ICON_BUTTON}
        >
          <ChevronDown size={18} className={`transition-transform ${isExpanded ? "rotate-180" : ""}`} aria-hidden />
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`${name} aus dem Plan entfernen`}
          title="Entfernen"
          className={ICON_BUTTON}
        >
          <Trash2 size={16} aria-hidden />
        </button>
      </div>

      {isExpanded ? (
        <div className="mt-3 grid gap-3 px-2 pb-1 md:grid-cols-2">
          <label className="block text-xs font-bold text-slate">
            Aufbau und Ablauf
            <textarea
              value={text.setup}
              onChange={(event) => onChange({ customSetup: event.target.value })}
              onBlur={(event) => onChange({ customSetup: normalize(event.target.value, original.setup) })}
              maxLength={12_000}
              rows={5}
              placeholder="Feldgröße, Gruppen, Regeln…"
              className={`mt-1 font-normal ${FIELD}`}
            />
          </label>
          <label className="block text-xs font-bold text-slate">
            Coaching Points
            <textarea
              value={text.cues}
              onChange={(event) => onChange({ customCues: event.target.value })}
              onBlur={(event) => onChange({ customCues: normalize(event.target.value, original.cues) })}
              maxLength={12_000}
              rows={5}
              placeholder="Worauf achten?"
              className={`mt-1 font-normal ${FIELD}`}
            />
          </label>
          <div className="flex gap-2 md:col-span-2">
            <button type="button" onClick={() => !isFirst && onMove(-1)} aria-disabled={isFirst} aria-label={`${name} nach oben`} title="Nach oben" className={ICON_BUTTON}>
              <ArrowUp size={18} aria-hidden />
            </button>
            <button type="button" onClick={() => !isLast && onMove(1)} aria-disabled={isLast} aria-label={`${name} nach unten`} title="Nach unten" className={ICON_BUTTON}>
              <ArrowDown size={18} aria-hidden />
            </button>
          </div>
          {drill && (
            <p className="text-xs text-slate md:col-span-2">
              Änderungen gelten nur für diesen Plan. Leere Felder zeigen wieder den Text des Drills.
            </p>
          )}
        </div>
      ) : (
        (text.setup || text.cues) && (
          <div className="mt-2 grid gap-x-6 gap-y-1 px-2 text-sm text-slate md:grid-cols-2">
            <p className="line-clamp-2 whitespace-pre-line break-words">{text.setup}</p>
            <p className="line-clamp-2 whitespace-pre-line break-words">{text.cues}</p>
          </div>
        )
      )}
    </li>
  );
}
