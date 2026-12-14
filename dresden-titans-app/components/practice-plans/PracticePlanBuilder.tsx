"use client";

import { useEffect, useRef, useState, useTransition, type ComponentProps, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { ArrowLeft, FileDown, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { deletePracticePlan, getPlanDrills, updatePracticePlan, type PlanDetail } from "@/lib/actions/practice-plans";
import { addMinutes, formatMinutes, planItemText, withTimes } from "@/lib/training-plan";
import { DrillPickerModal } from "./DrillPickerModal";
import { DuplicatePlanButton } from "./DuplicatePlanButton";
import { PlanItemCard, type PlanItem } from "./PlanItemCard";
import { DANGER, FIELD, FOCUS_RING, OFFLINE, PRIMARY, SECONDARY } from "./styles";

/** Was beim Speichern zum Server geht. Leere Felder müssen mit, sonst ließe sich ein Eintrag nie löschen. */
function toPayload(fields: ReturnType<typeof toFields>, items: PlanItem[]) {
  return {
    ...fields,
    items: items.map(({ drill, customTitle, customSetup, customCues, duration }) => ({
      drillId: drill?.id,
      customTitle: drill ? undefined : customTitle, // den Titel eines Drills setzt der Server
      customSetup,
      customCues,
      duration,
    })),
  };
}

function toFields(plan: PlanDetail) {
  return {
    title: plan.title,
    team: plan.team ?? "",
    date: plan.date ?? "",
    startTime: plan.startTime,
    playerCount: plan.playerCount ?? "",
    courtCount: plan.courtCount ?? "",
    duration: plan.duration ?? "",
    theme: plan.theme ?? "",
    notes: plan.notes ?? "",
  };
}

export function PracticePlanBuilder({ plan }: { plan: PlanDetail }) {
  const router = useRouter();
  const [fields, setFields] = useState(() => toFields(plan));
  const [items, setItems] = useState(plan.items);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, startDeleting] = useTransition();
  const [isExporting, startExporting] = useTransition();
  const newItemCount = useRef(0);

  const payload = toPayload(fields, items);
  const snapshot = JSON.stringify(payload);
  const [savedSnapshot, setSavedSnapshot] = useState(snapshot);
  const isDirty = snapshot !== savedSnapshot;
  useUnsavedWarning(isDirty);

  const startTime = fields.startTime || "18:00"; // leer, solange jemand die Uhrzeit neu eintippt
  const timedItems = withTimes(items, startTime);
  const totalMinutes = items.reduce((sum, item) => sum + item.duration, 0);
  const overview = fields.date ? `/practice-plans?date=${fields.date}` : "/practice-plans";

  const field = (name: keyof typeof fields) => ({
    value: fields[name],
    onChange: (event: { target: { value: string } }) => {
      const { value } = event.target;
      setFields((current) => ({ ...current, [name]: value }));
    },
  });

  const newItemId = () => `new-${++newItemCount.current}`;

  async function addDrills(ids: string[]) {
    const result = await getPlanDrills(ids).catch(() => OFFLINE);
    if (!result.success) return result.error;
    const added = result.drills.map((drill) => ({
      id: newItemId(),
      drill,
      customTitle: null,
      customSetup: null,
      customCues: null,
      duration: drill.duration,
    }));
    setItems((current) => [...current, ...added]);
    return added.length === ids.length ? null : "Ein Drill ist nicht mehr verfügbar.";
  }

  function addCustomItem() {
    const id = newItemId();
    setItems((current) => [...current, { id, drill: null, customTitle: "", customSetup: null, customCues: null, duration: 10 }]);
    setExpandedId(id);
  }

  async function save() {
    setIsSaving(true);
    setError("");
    const result = await updatePracticePlan(plan.id, payload).catch(() => OFFLINE);
    setIsSaving(false);
    if (result.success) setSavedSnapshot(snapshot); // Was seitdem getippt wurde, bleibt als ungespeichert erkannt
    else setError(result.error);
    return result.success;
  }

  function remove() {
    if (!confirm("Trainingsplan wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.")) return;
    setError("");
    startDeleting(async () => {
      const result = await deletePracticePlan(plan.id).catch(() => OFFLINE);
      if (result.success) router.replace(overview);
      else setError(result.error);
    });
  }

  function exportPdf() {
    setError("");
    startExporting(async () => {
      try {
        // Erst beim Klick laden, die PDF-Bibliothek ist groß
        const { downloadPlanPdf } = await import("./PlanPdf");
        await downloadPlanPdf({
          ...fields,
          startTime,
          totalMinutes,
          items: timedItems.map((item) => ({ ...item, ...planItemText(item) })),
        });
      } catch (cause) {
        console.error("PDF-Export:", cause);
        setError("Das PDF konnte nicht erstellt werden. Bitte versuche es erneut.");
      }
    });
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href={overview}
        className={`mb-4 mt-2 inline-flex items-center gap-2 rounded text-[13px] font-semibold text-slate transition-colors hover:text-primary ${FOCUS_RING}`}
      >
        <ArrowLeft size={16} aria-hidden /> Zurück zu Trainingsplänen
      </Link>

      <h1 className="sr-only">Trainingsplan bearbeiten</h1>

      <section aria-label="Eckdaten" className="mb-6 rounded-2xl border border-neutral/60 bg-white p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Field label="Titel" className="col-span-2 md:col-span-4" maxLength={120} required {...field("title")} />
          <Field label="Datum" type="date" {...field("date")} />
          <Field label="Beginn" type="time" required {...field("startTime")} />
          <Field label="Team" maxLength={60} placeholder="U12a" {...field("team")} />
          <Field label="Hallenzeit" maxLength={60} placeholder="90+30" {...field("duration")} />
          <Field label="Spieler" maxLength={60} placeholder="ca. 10–16" {...field("playerCount")} />
          <Field label="Felder" maxLength={60} placeholder="1" {...field("courtCount")} />
          <Field label="Thema" className="col-span-2" maxLength={200} placeholder="Pässe, Finishes…" {...field("theme")} />
          <label className="col-span-2 block text-xs font-bold text-slate md:col-span-4">
            Notizen
            <textarea
              rows={3}
              maxLength={5000}
              placeholder="Material, Absprachen, Rückblick nach dem Training…"
              className={`mt-1 font-normal ${FIELD}`}
              {...field("notes")}
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={exportPdf} disabled={isExporting} className={SECONDARY}>
            {isExporting ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <FileDown size={16} aria-hidden />}
            Als PDF speichern
          </button>
          <DuplicatePlanButton
            plan={{ id: plan.id, title: fields.title, date: fields.date || null }}
            onBefore={async () => !isDirty || save()} // sonst fehlten die letzten Änderungen in der Kopie
          />
          <button type="button" onClick={remove} disabled={isDeleting} className={DANGER}>
            <Trash2 size={16} aria-hidden /> Löschen
          </button>
        </div>
      </section>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-montserrat text-lg font-bold">Übungen</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={addCustomItem} className={SECONDARY}>
            <Plus size={16} aria-hidden /> Eigene Übung
          </button>
          <button type="button" onClick={() => setIsPicking(true)} className={PRIMARY}>
            <Plus size={16} aria-hidden /> Drills hinzufügen
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-neutral bg-white px-6 py-14 text-center text-sm text-slate">
          Noch keine Übungen. Wähle Drills aus der Library oder einer Playlist oder trage eine eigene Übung ein.
        </p>
      ) : (
        <SortableItems items={items} onReorder={setItems}>
          {timedItems.map((item) => (
            <PlanItemCard
              key={item.id}
              item={item}
              isExpanded={expandedId === item.id}
              onToggle={() => setExpandedId(expandedId === item.id ? null : item.id)}
              onRemove={() => setItems((current) => current.filter(({ id }) => id !== item.id))}
              onChange={(changes) =>
                setItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, ...changes } : entry)))
              }
            />
          ))}
        </SortableItems>
      )}

      <div className="sticky bottom-3 z-20 mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-neutral bg-white p-3 pl-5 shadow-lg">
        <p className="text-[13px] font-semibold text-slate">
          <span className="font-bold text-navy">{formatMinutes(totalMinutes)}</span> · {startTime} – {addMinutes(startTime, totalMinutes)} ·{" "}
          {items.length} {items.length === 1 ? "Übung" : "Übungen"}
        </p>
        <div className="ml-auto flex items-center gap-3">
          <span role="status" className="text-[13px] font-semibold text-slate">
            {isSaving ? "" : isDirty ? "Nicht gespeichert" : "Gespeichert"}
          </span>
          <button type="button" onClick={save} disabled={isSaving || !isDirty} className={PRIMARY}>
            {isSaving ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Save size={16} aria-hidden />}
            Speichern
          </button>
        </div>
        {error && (
          <p role="alert" className="w-full text-sm font-semibold text-red-700">
            {error}
          </p>
        )}
      </div>

      {isPicking && (
        <DrillPickerModal
          onClose={() => setIsPicking(false)}
          onAdd={addDrills}
          existingDrillIds={items.flatMap(({ drill }) => drill?.id ?? [])}
        />
      )}
    </div>
  );
}

/** Fragt nach, bevor ungespeicherte Änderungen verloren gehen */
function useUnsavedWarning(isDirty: boolean) {
  useEffect(() => {
    if (!isDirty) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // Links innerhalb der App (auch im Menü) laden die Seite nicht neu und lösen kein beforeunload aus.
    // ponytail: Die Zurück-Taste des Browsers fragt nicht nach, dafür bietet Next keinen Haken
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest("a[href]");
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || link.getAttribute("target") === "_blank") return;
      if (confirm("Nicht gespeicherte Änderungen verwerfen?")) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [isDirty]);
}

function SortableItems({
  items,
  onReorder,
  children,
}: {
  items: PlanItem[];
  onReorder: (items: PlanItem[]) => void;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const position = (id: UniqueIdentifier) => items.findIndex((item) => item.id === id);
  const name = (id: UniqueIdentifier) => {
    const item = items[position(id)];
    return (item && planItemText(item).title) || "Übung";
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${name(active.id)} aufgenommen, Platz ${position(active.id) + 1} von ${items.length}.`,
    onDragOver: ({ active, over }) => (over ? `${name(active.id)} auf Platz ${position(over.id) + 1}.` : undefined),
    onDragEnd: ({ active, over }) =>
      over ? `${name(active.id)} auf Platz ${position(over.id) + 1} abgelegt.` : `${name(active.id)} abgelegt.`,
    onDragCancel: ({ active }) => `Sortieren abgebrochen, ${name(active.id)} bleibt auf dem alten Platz.`,
  };

  return (
    // Feste id: Sonst vergeben Server und Browser verschiedene (Hydration-Fehler)
    <DndContext
      id="plan-items"
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id) onReorder(arrayMove(items, position(active.id), position(over.id)));
      }}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: "Leertaste nimmt die Übung auf, Pfeiltasten verschieben sie, Leertaste legt sie ab, Escape bricht ab.",
        },
      }}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <ol className="space-y-2">{children}</ol>
      </SortableContext>
    </DndContext>
  );
}

function Field({ label, className = "", ...props }: { label: string } & ComponentProps<"input">) {
  return (
    <label className={`block min-w-0 text-xs font-bold text-slate ${className}`}>
      {label}
      <input autoComplete="off" className={`mt-1 font-semibold ${FIELD}`} {...props} />
    </label>
  );
}
