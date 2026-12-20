"use client";

import {
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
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
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ClipboardList,
  Clock,
  Globe,
  GripVertical,
  Loader2,
  Lock,
  MoreHorizontal,
  Pencil,
  Share2,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { Category, Visibility } from "@prisma/client";
import {
  deletePlaylist,
  removeDrillFromPlaylist,
  reorderPlaylist,
  setPlaylistVisibility,
  updatePlaylist,
} from "@/features/playlists/actions/playlists";
import { createPracticePlanFromPlaylist } from "@/features/practice-plans/actions/practice-plans";
import { shareCurrentPage } from "@/shared/lib/share";
import { formatMinutes } from "@/features/practice-plans/training-plan";
import { EmptyState } from "@/features/drills/components/EmptyState";
import {
  DANGER,
  FIELD,
  FOCUS_RING,
  ICON_BUTTON,
  OFFLINE,
  PRIMARY,
  SECONDARY,
} from "@/features/practice-plans/components/styles";
import { DrillRowBody } from "./DrillRowBody";

const VISIBILITY = {
  PRIVATE: { label: "Privat", icon: Lock },
  TEAM: { label: "Team", icon: Users },
  PUBLIC: { label: "Öffentlich", icon: Globe },
};

interface PlaylistDrill {
  id: string;
  title: string;
  category: Category;
  duration: number; // Minuten
  posterImage: string | null;
  author: { name: string };
}

interface PlaylistDetailViewProps {
  playlist: {
    id: string;
    title: string;
    description: string | null;
    visibility: Visibility;
    authorName: string;
    isOwner: boolean;
    drills: PlaylistDrill[];
  };
}

export function PlaylistDetailView({ playlist }: PlaylistDetailViewProps) {
  const { isOwner } = playlist;
  const router = useRouter();
  // Die Seite ändert sich sofort. Schlägt das Speichern fehl, springt sie von selbst zurück.
  const [drills, setDrills] = useOptimistic(playlist.drills);
  const [visibility, setVisibility] = useOptimistic(playlist.visibility);
  const [, startSaving] = useTransition();
  const [isCreatingPlan, startCreatingPlan] = useTransition();
  const [isDeleting, startDeleting] = useTransition();
  const [isEditing, setIsEditing] = useState(false);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const [message, setMessage] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  const showError = (text: string) => setMessage({ text, isError: true });

  function changeVisibility(next: Visibility) {
    setMessage(null);
    startSaving(async () => {
      setVisibility(next);
      const result = await setPlaylistVisibility(playlist.id, next).catch(
        () => OFFLINE,
      );
      if (!result.success) showError(result.error);
    });
  }

  function reorder(next: PlaylistDrill[]) {
    setMessage(null);
    startSaving(async () => {
      setDrills(next);
      const result = await reorderPlaylist(
        playlist.id,
        next.map(({ id }) => id),
      ).catch(() => OFFLINE);
      if (!result.success) showError(result.error);
    });
  }

  function removeDrill(drillId: string) {
    setMessage(null);
    startSaving(async () => {
      setDrills((current) => current.filter(({ id }) => id !== drillId));
      const result = await removeDrillFromPlaylist(playlist.id, drillId).catch(
        () => OFFLINE,
      );
      if (!result.success) showError(result.error);
    });
  }

  function createPlan() {
    setMessage(null);
    startCreatingPlan(async () => {
      const result = await createPracticePlanFromPlaylist(playlist.id).catch(
        () => OFFLINE,
      );
      if (result.success) router.push(`/practice-plans/${result.planId}`);
      else showError(result.error);
    });
  }

  function removePlaylist() {
    if (isDeleting) return; // das Sheet lässt sich währenddessen erneut öffnen
    if (
      !confirm(
        "Playlist wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.",
      )
    )
      return;
    setMessage(null);
    startDeleting(async () => {
      const result = await deletePlaylist(playlist.id).catch(() => OFFLINE);
      if (result.success) router.replace("/playlists");
      else showError(result.error);
    });
  }

  async function share() {
    // Der Link ist kein Freibrief: Wer die Playlist nicht sehen darf, bekommt „nicht gefunden“
    if (visibility === "PRIVATE") {
      showError(
        "Diese Playlist ist privat. Stelle sie auf „Team“ oder „Öffentlich“, damit andere den Link öffnen können.",
      );
      return;
    }
    const text = await shareCurrentPage(playlist.title);
    setMessage(text ? { text, isError: text !== "Link kopiert" } : null);
  }

  const VisibilityIcon = VISIBILITY[visibility].icon;
  // Unter md stehen Bearbeiten, Teilen und Löschen in einem Sheet
  const more = [
    isOwner && {
      label: "Titel und Beschreibung bearbeiten",
      icon: Pencil,
      run: () => setIsEditing(true),
    },
    { label: "Teilen", icon: Share2, run: share },
    isOwner && {
      label: "Löschen",
      icon: Trash2,
      run: removePlaylist,
      isDanger: true,
    },
  ].filter((action) => action !== false);

  return (
    <div className="mx-auto max-w-5xl pb-16">
      {/* Unter lg zeigt die Top-Bar schon „Zurück“ */}
      <Link
        href="/playlists"
        className={`mb-6 mt-2 hidden items-center gap-2 rounded text-sm font-semibold text-slate transition-colors hover:text-primary lg:inline-flex ${FOCUS_RING}`}
      >
        <ArrowLeft size={16} aria-hidden /> Zurück zu Playlists
      </Link>

      <header className="mb-6 max-md:mt-2 md:mb-8">
        {isEditing ? (
          <EditForm playlist={playlist} onClose={() => setIsEditing(false)} />
        ) : (
          <>
            <div className="flex items-start gap-2">
              <h1 className="min-w-0 break-words font-montserrat text-xl font-bold text-navy md:text-3xl">
                {playlist.title}
              </h1>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  aria-label="Titel und Beschreibung bearbeiten"
                  title="Titel und Beschreibung bearbeiten"
                  className={`${ICON_BUTTON} max-md:hidden`}
                >
                  <Pencil size={16} aria-hidden />
                </button>
              )}
            </div>
            {playlist.description && (
              <p className="mt-1 max-w-2xl whitespace-pre-line break-words text-base leading-relaxed text-slate">
                {playlist.description}
              </p>
            )}
          </>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate">
          <span className="inline-flex items-center gap-1.5">
            <VisibilityIcon size={14} aria-hidden />
            {isOwner ? (
              <select
                aria-label="Sichtbarkeit"
                value={visibility}
                onChange={(event) =>
                  changeVisibility(event.target.value as Visibility)
                }
                className={`cursor-pointer rounded-lg border border-neutral bg-white px-2 py-1.5 text-base max-lg:min-h-11 pointer-coarse:min-h-11 md:text-sm ${FOCUS_RING}`}
              >
                {Object.entries(VISIBILITY).map(([value, { label }]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            ) : (
              VISIBILITY[visibility].label
            )}
          </span>
          {!isOwner && <span>Geteilt von {playlist.authorName}</span>}
          <span className="tabular-nums">
            {drills.length} {drills.length === 1 ? "Drill" : "Drills"}
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Clock size={14} aria-hidden />
            <span className="sr-only">Gesamtdauer:</span>
            {formatMinutes(
              drills.reduce((sum, drill) => sum + drill.duration, 0),
            )}
          </span>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={createPlan}
            disabled={isCreatingPlan || drills.length === 0}
            className={`${PRIMARY} max-md:flex-1`}
          >
            {isCreatingPlan ? (
              <Loader2 size={16} className="animate-spin" aria-hidden />
            ) : (
              <ClipboardList size={16} aria-hidden />
            )}
            Als Trainingsplan verwenden
          </button>
          <button
            type="button"
            onClick={share}
            className={`${SECONDARY} max-md:hidden`}
          >
            <Share2 size={16} aria-hidden /> Teilen
          </button>
          {isOwner && (
            <button
              type="button"
              onClick={removePlaylist}
              disabled={isDeleting}
              className={`${DANGER} max-md:hidden`}
            >
              <Trash2 size={16} aria-hidden /> Löschen
            </button>
          )}
          <button
            type="button"
            onClick={() => sheetRef.current?.showModal()}
            aria-label="Weitere Aktionen"
            title="Weitere Aktionen"
            className={`${ICON_BUTTON} border border-neutral bg-white md:hidden`}
          >
            <MoreHorizontal size={20} aria-hidden />
          </button>
        </div>

        {/* Immer im Baum, sonst lesen Screenreader die erste Meldung nicht vor */}
        <p
          role="status"
          className={`mt-3 text-sm font-semibold empty:hidden ${message?.isError ? "text-red-700" : "text-emerald-700"}`}
        >
          {message?.text}
        </p>
      </header>

      {drills.length === 0 ? (
        <EmptyState
          title="Playlist ist leer"
          text={
            isOwner
              ? "Öffne einen Drill in der Library und füge ihn über „Zu Playlist“ hinzu."
              : "Hier gibt es noch keine Drills."
          }
          action={{ href: "/drills", label: "Zur Drill Library" }}
        />
      ) : (
        <DrillList
          drills={drills}
          isOwner={isOwner}
          onReorder={reorder}
          onRemove={removeDrill}
        />
      )}

      <dialog
        ref={sheetRef}
        aria-labelledby="playlist-actions-title"
        onMouseDown={(event) => {
          pressedBackdrop.current = event.target === event.currentTarget;
        }}
        onClick={(event) => {
          // Der Inhalt füllt den Dialog ganz aus, ein direkter Treffer ist also der Hintergrund
          if (pressedBackdrop.current && event.target === event.currentTarget)
            event.currentTarget.close();
        }}
        className="sheet"
      >
        <div className="px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="mb-2 flex items-center justify-between">
            <h2 id="playlist-actions-title" className="text-xl font-bold">
              Weitere Aktionen
            </h2>
            <button
              type="button"
              onClick={() => sheetRef.current?.close()}
              aria-label="Schließen"
              className={`${ICON_BUTTON} -mr-2`}
            >
              <X size={18} aria-hidden />
            </button>
          </div>
          <ul>
            {more.map(({ label, icon: Icon, run, isDanger }) => (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => {
                    sheetRef.current?.close();
                    run();
                  }}
                  className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-left text-base hover:bg-ice ${isDanger ? "text-red-700" : ""} ${FOCUS_RING}`}
                >
                  <Icon size={18} aria-hidden /> {label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </div>
  );
}

function EditForm({
  playlist,
  onClose,
}: {
  playlist: PlaylistDetailViewProps["playlist"];
  onClose: () => void;
}) {
  const [isSaving, startSaving] = useTransition();
  const [error, setError] = useState("");

  // onSubmit statt action: React würde die Felder sonst auch nach einem Fehler leeren
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    startSaving(async () => {
      const result = await updatePlaylist(playlist.id, {
        title: String(data.get("title")),
        description: String(data.get("description")),
      }).catch(() => OFFLINE);
      if (result.success) onClose();
      else setError(result.error);
    });
  }

  return (
    <form
      onSubmit={save}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !isSaving) onClose();
      }}
      className="max-w-2xl space-y-3 rounded-2xl border border-neutral/60 bg-white p-4"
    >
      <label className="block text-xs font-bold text-slate">
        Titel
        <input
          name="title"
          defaultValue={playlist.title}
          required
          maxLength={100}
          autoFocus
          autoComplete="off"
          className={`mt-1 font-semibold text-navy ${FIELD}`}
        />
      </label>
      <label className="block text-xs font-bold text-slate">
        Beschreibung (optional)
        <textarea
          name="description"
          defaultValue={playlist.description ?? ""}
          maxLength={500}
          rows={3}
          className={`mt-1 font-normal text-navy ${FIELD}`}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={isSaving} className={PRIMARY}>
          {isSaving && (
            <Loader2 size={16} className="animate-spin" aria-hidden />
          )}
          Speichern
        </button>
        <button
          type="button"
          onClick={onClose}
          disabled={isSaving}
          className={SECONDARY}
        >
          <X size={16} aria-hidden /> Abbrechen
        </button>
      </div>
    </form>
  );
}

function DrillList({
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
