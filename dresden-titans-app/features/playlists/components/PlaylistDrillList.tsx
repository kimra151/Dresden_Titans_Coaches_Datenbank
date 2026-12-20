"use client";

import { useState } from "react";
import Link from "next/link";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical, Trash2 } from "lucide-react";
import type { Category } from "@prisma/client";
import { FOCUS_RING, ICON_BUTTON } from "@/features/practice-plans/components/styles";
import { DrillRowBody } from "./DrillRowBody";

export interface PlaylistDrill {
  id: string;
  title: string;
  category: Category;
  duration: number; // Minuten
  posterImage: string | null;
  author: { name: string };
}

export function DrillList({
  drills,
  isOwner,
  onReorder,
  onRemove,
}: {
  drills: PlaylistDrill[];
  isOwner: boolean;
  onReorder: (drills: PlaylistDrill[]) => void;
  onRemove: (drillId: string) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const [moved, setMoved] = useState("");
  const position = (id: UniqueIdentifier) =>
    drills.findIndex((drill) => drill.id === id);
  const name = (id: UniqueIdentifier) => drills[position(id)]?.title ?? "Drill";

  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `${name(active.id)} aufgenommen, Platz ${position(active.id) + 1} von ${drills.length}.`,
    onDragOver: ({ active, over }) =>
      over
        ? `${name(active.id)} auf Platz ${position(over.id) + 1}.`
        : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `${name(active.id)} auf Platz ${position(over.id) + 1} abgelegt.`
        : `${name(active.id)} abgelegt.`,
    onDragCancel: ({ active }) =>
      `Sortieren abgebrochen, ${name(active.id)} bleibt auf dem alten Platz.`,
  };

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (over && active.id !== over.id)
      onReorder(arrayMove(drills, position(active.id), position(over.id)));
  }

  return (
    // Feste id: Sonst vergeben Server und Browser verschiedene (Hydration-Fehler)
    <DndContext
      id="playlist-drills"
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "Leertaste nimmt den Drill auf, Pfeiltasten verschieben ihn, Leertaste legt ihn ab, Escape bricht ab.",
        },
      }}
    >
      <SortableContext
        items={drills}
        strategy={verticalListSortingStrategy}
        disabled={!isOwner}
      >
        {/* Unter md randlos über die ganze Breite (AppShell hat dort p-4), wie die Drill-Liste */}
        <ol className="-mx-4 divide-y divide-neutral/60 bg-white md:mx-0 md:rounded-2xl md:border md:border-neutral/60">
          {drills.map((drill, index) => (
            <DrillRow
              key={drill.id}
              drill={drill}
              isOwner={isOwner}
              onRemove={onRemove}
              // Ohne Ziehen: Knöpfe, am Handy die einzige Möglichkeit neben dem Griff
              onMove={(step) => {
                onReorder(arrayMove(drills, index, index + step));
                setMoved(
                  `${drill.title} auf Platz ${index + step + 1} von ${drills.length}.`,
                );
              }}
              isFirst={index === 0}
              isLast={index === drills.length - 1}
            />
          ))}
        </ol>
        <p aria-live="polite" className="sr-only">
          {moved}
        </p>
      </SortableContext>
    </DndContext>
  );
}

function DrillRow({
  drill,
  isOwner,
  onRemove,
  onMove,
  isFirst,
  isLast,
}: {
  drill: PlaylistDrill;
  isOwner: boolean;
  onRemove: (drillId: string) => void;
  onMove: (step: -1 | 1) => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: drill.id,
    attributes: { roleDescription: "sortierbar" },
  });

  return (
    <li
      ref={setNodeRef}
      // x: 0, weil sich eine Liste nur nach oben und unten sortieren lässt
      style={{
        transform: CSS.Translate.toString(transform && { ...transform, x: 0 }),
        transition,
      }}
      className={`px-4 py-3 md:flex md:items-center md:gap-3 ${isDragging ? "relative z-10 bg-white shadow-lg ring-1 ring-primary" : ""}`}
    >
      <Link
        href={`/drills/${drill.id}`}
        className={`flex min-w-0 gap-3 rounded-lg md:flex-1 ${FOCUS_RING}`}
      >
        <DrillRowBody drill={drill} />
      </Link>

      {isOwner && (
        <div className="mt-1 flex justify-end md:mt-0">
          <button
            type="button"
            onClick={() => !isFirst && onMove(-1)}
            aria-disabled={isFirst}
            aria-label={`${drill.title} nach oben`}
            title="Nach oben"
            className={ICON_BUTTON}
          >
            <ArrowUp size={18} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => !isLast && onMove(1)}
            aria-disabled={isLast}
            aria-label={`${drill.title} nach unten`}
            title="Nach unten"
            className={ICON_BUTTON}
          >
            <ArrowDown size={18} aria-hidden />
          </button>
          {/* touch-none nur am Griff, damit die Seite am Handy sonst normal scrollt */}
          <button
            ref={setActivatorNodeRef}
            type="button"
            aria-label={`${drill.title} verschieben`}
            title="Ziehen zum Verschieben"
            className={`${ICON_BUTTON} cursor-grab touch-none active:cursor-grabbing`}
            {...attributes}
            {...listeners}
          >
            <GripVertical size={18} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => onRemove(drill.id)}
            aria-label={`${drill.title} aus der Playlist entfernen`}
            title="Aus der Playlist entfernen"
            className={`${ICON_BUTTON} hover:bg-red-50 hover:text-red-700`}
          >
            <Trash2 size={16} aria-hidden />
          </button>
        </div>
      )}
    </li>
  );
}
