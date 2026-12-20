"use client";

import { useRef, useState, useTransition, type ComponentProps, type ReactNode } from "react";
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
import { ArrowLeft, ChevronDown, FileDown, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { deletePracticePlan, getPlanDrills, updatePracticePlan, type PlanDetail } from "@/features/practice-plans/actions/practice-plans";
import { addMinutes, formatDay, formatMinutes, planItemText, withTimes } from "@/features/practice-plans/training-plan";
import { useUnsavedWarning } from "@/shared/hooks/useUnsavedWarning";
import { DrillPickerModal } from "./DrillPickerModal";
import { DuplicatePlanButton } from "./DuplicatePlanButton";
import { PlanItemCard, type PlanItem } from "./PlanItemCard";
import { PlanReadView } from "./PlanReadView";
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
  const [moved, setMoved] = useState(""); // Ansage für Screenreader nach Hoch/Runter
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, startDeleting] = useTransition();
  const [isExporting, startExporting] = useTransition();
  const newItemCount = useRef(0);
  // Einmal beim Öffnen bestimmt, sonst spränge die Ansicht beim Entfernen der letzten Übung
  const [hadItems] = useState(plan.items.length > 0);
  const [mode, setMode] = useState<"read" | "edit">(hadItems ? "read" : "edit");

  const payload = toPayload(fields, items);
  const snapshot = JSON.stringify(payload);
  const [savedSnapshot, setSavedSnapshot] = useState(snapshot);
  const [hasSaved, setHasSaved] = useState(false); // hält die Leiste im „Ablauf“ offen, sonst verschwände „Gespeichert“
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

  function move(id: string, direction: -1 | 1) {
    const from = items.findIndex((item) => item.id === id);
    const to = from + direction;
    if (to < 0 || to >= items.length) return;
    setItems(arrayMove(items, from, to));
    setMoved(`${planItemText(items[from]).title || "Übung"} auf Platz ${to + 1} von ${items.length}.`);
  }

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
    if (result.success) setHasSaved(true);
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

  const actions = (
    <div className="mt-6 flex flex-wrap gap-2">
      <button type="button" onClick={exportPdf} disabled={isExporting} className={SECONDARY}>
        {isExporting ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <FileDown size={16} aria-hidden />}
        Als PDF speichern
      </button>
      <DuplicatePlanButton
        plan={{ id: plan.id, title: fields.title, date: fields.date || null }}
        onBefore={async () => !isDirty || save()} // sonst fehlten die letzten Änderungen in der Kopie
      />
      {mode === "edit" && (
        <button type="button" onClick={remove} disabled={isDeleting} className={DANGER}>
          <Trash2 size={16} aria-hidden /> Löschen
        </button>
      )}
    </div>
  );
  const info = [
    fields.date && formatDay(fields.date),
    `${startTime} bis ${addMinutes(startTime, totalMinutes)}`,
    formatMinutes(totalMinutes),
    fields.team.trim(),
  ]
    .filter(Boolean)
    .join(" · ");
  const modeButton = (value: typeof mode, label: string) => (
    <button
      type="button"
      onClick={() => setMode(value)}
      aria-pressed={mode === value}
      className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors ${FOCUS_RING} ${
        mode === value ? "bg-navy text-white" : "text-slate hover:bg-ice"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="mx-auto max-w-5xl">
      {/* Unter lg zeigt die Top-Bar den Weg zurück */}
      <Link
        href={overview}
        className={`mb-4 mt-2 hidden items-center gap-2 rounded text-sm font-semibold text-slate transition-colors hover:text-primary lg:inline-flex ${FOCUS_RING}`}
      >
        <ArrowLeft size={16} aria-hidden /> Zurück zu Trainingsplänen
      </Link>

      <h1 className="break-words font-montserrat text-xl font-bold [overflow-wrap:anywhere]">
        {fields.title.trim() || "Trainingsplan ohne Titel"}
      </h1>
      <p className="mt-1 text-base text-slate">{info}</p>

      <div role="group" aria-label="Ansicht" className="mb-4 mt-4 grid max-w-md grid-cols-2 gap-1 rounded-xl border border-neutral bg-white p-1">
        {modeButton("read", "Ablauf")}
        {modeButton("edit", "Bearbeiten")}
      </div>

      {mode === "read" ? (
        <PlanReadView items={timedItems} notes={fields.notes} onEdit={() => setMode("edit")} />
      ) : (
        <>
          <details open={!hadItems} className="rounded-2xl border border-neutral/60 bg-white">
            <summary
              className={`flex min-h-11 cursor-pointer list-none items-center justify-between rounded-2xl px-4 text-base font-semibold [&::-webkit-details-marker]:hidden [details[open]_&_svg]:rotate-180 ${FOCUS_RING}`}
            >
              Eckdaten
              <ChevronDown size={18} className="transition-transform motion-reduce:transition-none" aria-hidden />
            </summary>
            <div className="grid grid-cols-2 gap-3 p-4 pt-2 sm:p-5 sm:pt-2 md:grid-cols-4">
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
          </details>

          <div className="mb-3 mt-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-montserrat text-xl font-bold">Übungen</h2>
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
              {timedItems.map((item, index) => (
                <PlanItemCard
                  key={item.id}
                  item={item}
                  isExpanded={expandedId === item.id}
                  isFirst={index === 0}
                  isLast={index === items.length - 1}
                  onMove={(direction) => move(item.id, direction)}
                  onToggle={() => setExpandedId(expandedId === item.id ? null : item.id)}
                  onRemove={() => {
                    // Der Papierkorb liegt neben dem Aufklappen, eigene Texte wären sonst mit einem Fehltipp weg
                    if (!confirm("Übung aus dem Plan entfernen?")) return;
                    setItems((current) => current.filter(({ id }) => id !== item.id));
                  }}
                  onChange={(changes) =>
                    setItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, ...changes } : entry)))
                  }
                />
              ))}
            </SortableItems>
          )}
          <p aria-live="polite" className="sr-only">
            {moved}
          </p>
        </>
      )}

      {actions}

      {(mode === "edit" || isDirty || isSaving || hasSaved || error) && (
        <div className="sticky bottom-[calc(0.75rem+var(--spacing-bottomnav))] z-20 mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-neutral bg-white p-2 pl-4 shadow-lg sm:p-3 sm:pl-5">
          <p className="text-sm font-semibold text-slate">
            <span className="font-bold text-navy">{formatMinutes(totalMinutes)}</span>
            {/* Am Handy steht das schon unter dem Titel */}
            <span className="max-sm:hidden">
              {" "}
              · {startTime} – {addMinutes(startTime, totalMinutes)} · {items.length} {items.length === 1 ? "Übung" : "Übungen"}
            </span>
          </p>
          <div className="ml-auto flex items-center gap-3">
            <span role="status" className={`text-sm font-semibold ${isDirty ? "text-navy" : "text-slate"}`}>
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
      )}

      {isPicking && (
        <DrillPickerModal
          onClose={() => setIsPicking(false)}
          onAdd={addDrills}
          isDirty={isDirty}
          existingDrillIds={items.flatMap(({ drill }) => drill?.id ?? [])}
        />
      )}
    </div>
  );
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
