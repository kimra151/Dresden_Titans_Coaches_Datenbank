"use client";

import { useOptimistic, useState, useTransition, type ComponentProps, type FormEvent } from "react";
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
  ArrowLeft,
  ClipboardList,
  Clock,
  FolderHeart,
  Globe,
  GripVertical,
  Loader2,
  Lock,
  Pencil,
  Share2,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { Visibility } from "@prisma/client";
import {
  deletePlaylist,
  removeDrillFromPlaylist,
  reorderPlaylist,
  setPlaylistVisibility,
  updatePlaylist,
} from "@/lib/actions/playlists";
import { createPracticePlanFromPlaylist } from "@/lib/actions/practice-plans";
import { shareCurrentPage } from "@/lib/share";
import { formatMinutes } from "@/lib/training-plan";
import { CATEGORY_LABELS } from "@/lib/utils/labels";

const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";
const BUTTON = `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold transition-colors disabled:opacity-50 ${FOCUS_RING}`;
const SECONDARY = `${BUTTON} border border-neutral bg-white hover:bg-ice`;
const PRIMARY = `${BUTTON} bg-primary text-white hover:bg-navy`;
// Mobil 16px, sonst zoomt iOS beim Tippen hinein
const FIELD = `w-full rounded-xl border border-neutral bg-white px-4 py-2.5 text-base sm:text-sm ${FOCUS_RING}`;

const OFFLINE = { success: false as const, error: "Keine Verbindung. Bitte versuche es erneut." };

const VISIBILITY = {
  PRIVATE: { label: "Privat", icon: Lock },
  TEAM: { label: "Team", icon: Users },
  PUBLIC: { label: "Öffentlich", icon: Globe },
};

interface PlaylistDrill {
  id: string;
  title: string;
  category: keyof typeof CATEGORY_LABELS;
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
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const showError = (text: string) => setMessage({ text, isError: true });

  function changeVisibility(next: Visibility) {
    setMessage(null);
    startSaving(async () => {
      setVisibility(next);
      const result = await setPlaylistVisibility(playlist.id, next).catch(() => OFFLINE);
      if (!result.success) showError(result.error);
    });
  }

  function reorder(next: PlaylistDrill[]) {
    setMessage(null);
    startSaving(async () => {
      setDrills(next);
      const result = await reorderPlaylist(playlist.id, next.map(({ id }) => id)).catch(() => OFFLINE);
      if (!result.success) showError(result.error);
    });
  }

  function removeDrill(drillId: string) {
    setMessage(null);
    startSaving(async () => {
      setDrills((current) => current.filter(({ id }) => id !== drillId));
      const result = await removeDrillFromPlaylist(playlist.id, drillId).catch(() => OFFLINE);
      if (!result.success) showError(result.error);
    });
  }

  function createPlan() {
    setMessage(null);
    startCreatingPlan(async () => {
      const result = await createPracticePlanFromPlaylist(playlist.id).catch(() => OFFLINE);
      if (result.success) router.push(`/practice-plans/${result.planId}`);
      else showError(result.error);
    });
  }

  function removePlaylist() {
    if (!confirm("Playlist wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.")) return;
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
      showError("Diese Playlist ist privat. Stelle sie auf „Team“ oder „Öffentlich“, damit andere den Link öffnen können.");
      return;
    }
    const text = await shareCurrentPage(playlist.title);
    setMessage(text ? { text, isError: text !== "Link kopiert" } : null);
  }

  const VisibilityIcon = VISIBILITY[visibility].icon;

  return (
    <div className="mx-auto max-w-5xl pb-16 animate-in fade-in duration-500">
      <Link
        href="/playlists"
        className={`mb-6 mt-2 inline-flex items-center gap-2 rounded text-[13px] font-semibold text-slate transition-colors hover:text-primary ${FOCUS_RING}`}
      >
        <ArrowLeft size={16} aria-hidden /> Zurück zu Playlists
      </Link>

      <header className="mb-8">
        {isEditing ? (
          <EditForm playlist={playlist} onClose={() => setIsEditing(false)} />
        ) : (
          <>
            <div className="flex items-start gap-2">
              <h1 className="min-w-0 break-words font-montserrat text-2xl font-bold uppercase tracking-tight sm:text-3xl">
                {playlist.title}
              </h1>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  aria-label="Titel und Beschreibung bearbeiten"
                  title="Titel und Beschreibung bearbeiten"
                  className={`shrink-0 rounded-xl p-2.5 text-slate transition-colors hover:bg-white hover:text-primary ${FOCUS_RING}`}
                >
                  <Pencil size={16} aria-hidden />
                </button>
              )}
            </div>
            {playlist.description && (
              <p className="mt-1 max-w-2xl whitespace-pre-line break-words text-[15px] leading-relaxed text-slate">
                {playlist.description}
              </p>
            )}
          </>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-semibold text-slate">
          <span className="inline-flex items-center gap-1.5">
            <VisibilityIcon size={14} aria-hidden />
            {isOwner ? (
              <select
                aria-label="Sichtbarkeit"
                value={visibility}
                onChange={(event) => changeVisibility(event.target.value as Visibility)}
                className={`cursor-pointer rounded-lg border border-neutral bg-white px-2 py-1.5 ${FOCUS_RING}`}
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
          <span>
            {drills.length} {drills.length === 1 ? "Drill" : "Drills"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock size={14} aria-hidden />
            <span className="sr-only">Gesamtdauer:</span>
            {formatMinutes(drills.reduce((sum, drill) => sum + drill.duration, 0))}
          </span>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={createPlan} disabled={isCreatingPlan || drills.length === 0} className={PRIMARY}>
            {isCreatingPlan ? (
              <Loader2 size={16} className="animate-spin" aria-hidden />
            ) : (
              <ClipboardList size={16} aria-hidden />
            )}
            Als Trainingsplan verwenden
          </button>
          <button type="button" onClick={share} className={SECONDARY}>
            <Share2 size={16} aria-hidden /> Teilen
          </button>
          {isOwner && (
            <button
              type="button"
              onClick={removePlaylist}
              disabled={isDeleting}
              className={`${BUTTON} border border-red-200 bg-white text-red-700 hover:bg-red-50`}
            >
              <Trash2 size={16} aria-hidden /> Löschen
            </button>
          )}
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
        <div className="flex flex-col items-center rounded-3xl border border-neutral/60 bg-white px-6 py-20 text-center">
          <FolderHeart size={40} className="mb-4 text-neutral" aria-hidden />
          <h2 className="mb-2 text-lg font-bold">Playlist ist leer</h2>
          <p className="mb-6 max-w-md text-sm text-slate">
            {isOwner
              ? "Öffne einen Drill in der Library und füge ihn über „Zu Playlist“ hinzu."
              : "Hier gibt es noch keine Drills."}
          </p>
          <Link href="/drills" className={PRIMARY}>
            Zur Drill Library
          </Link>
        </div>
      ) : (
        <DrillList drills={drills} isOwner={isOwner} onReorder={reorder} onRemove={removeDrill} />
      )}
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
          {isSaving && <Loader2 size={16} className="animate-spin" aria-hidden />}
          Speichern
        </button>
        <button type="button" onClick={onClose} disabled={isSaving} className={SECONDARY}>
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
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const position = (id: UniqueIdentifier) => drills.findIndex((drill) => drill.id === id);
  const name = (id: UniqueIdentifier) => drills[position(id)]?.title ?? "Drill";

  const announcements: Announcements = {
    onDragStart: ({ active }) => `${name(active.id)} aufgenommen, Platz ${position(active.id) + 1} von ${drills.length}.`,
    onDragOver: ({ active, over }) => (over ? `${name(active.id)} auf Platz ${position(over.id) + 1}.` : undefined),
    onDragEnd: ({ active, over }) =>
      over ? `${name(active.id)} auf Platz ${position(over.id) + 1} abgelegt.` : `${name(active.id)} abgelegt.`,
    onDragCancel: ({ active }) => `Sortieren abgebrochen, ${name(active.id)} bleibt auf dem alten Platz.`,
  };

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (over && active.id !== over.id) onReorder(arrayMove(drills, position(active.id), position(over.id)));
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
          draggable: "Leertaste nimmt den Drill auf, Pfeiltasten verschieben ihn, Leertaste legt ihn ab, Escape bricht ab.",
        },
      }}
    >
      <SortableContext items={drills} strategy={verticalListSortingStrategy} disabled={!isOwner}>
        <ol className="space-y-3">
          {drills.map((drill, index) => (
            <DrillRow key={drill.id} drill={drill} position={index + 1} isOwner={isOwner} onRemove={onRemove} />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

function DrillRow({
  drill,
  position,
  isOwner,
  onRemove,
}: {
  drill: PlaylistDrill;
  position: number;
  isOwner: boolean;
  onRemove: (drillId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: drill.id,
    attributes: { roleDescription: "sortierbar" },
  });

  return (
    <li
      ref={setNodeRef}
      // x: 0, weil sich eine Liste nur nach oben und unten sortieren lässt
      style={{ transform: CSS.Translate.toString(transform && { ...transform, x: 0 }), transition }}
      className={`flex items-center gap-2 rounded-2xl border bg-white p-3 sm:gap-4 ${
        isDragging ? "relative z-10 border-primary shadow-lg" : "border-neutral/60"
      }`}
    >
      {isOwner && (
        // touch-none nur am Griff, damit die Seite am Handy sonst normal scrollt
        <IconButton
          ref={setActivatorNodeRef}
          label={`${drill.title} verschieben`}
          className="-mr-1 cursor-grab touch-none hover:bg-ice hover:text-primary active:cursor-grabbing sm:-mr-2"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={18} aria-hidden />
        </IconButton>
      )}

      <span className="w-6 shrink-0 text-center text-[13px] font-bold text-primary">{position}</span>

      <Link
        href={`/drills/${drill.id}`}
        className={`group flex min-w-0 flex-1 items-center gap-3 rounded-xl sm:gap-4 ${FOCUS_RING}`}
      >
        <span className="h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-ice sm:h-16 sm:w-24">
          {drill.posterImage && (
            // eslint-disable-next-line @next/next/no-img-element -- Domain des Buckets steht noch nicht fest
            <img src={drill.posterImage} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" />
          )}
        </span>
        <span className="min-w-0">
          <span className="line-clamp-2 text-[15px] font-bold transition-colors group-hover:text-primary">
            {drill.title}
          </span>
          <span className="mt-1 block text-xs text-slate">
            {CATEGORY_LABELS[drill.category]} · {drill.duration} Min
            <span className="hidden sm:inline"> · {drill.author.name}</span>
          </span>
        </span>
      </Link>

      {isOwner && (
        <IconButton
          label={`${drill.title} aus der Playlist entfernen`}
          onClick={() => onRemove(drill.id)}
          className="hover:bg-red-50 hover:text-red-700"
        >
          <Trash2 size={16} aria-hidden />
        </IconButton>
      )}
    </li>
  );
}

function IconButton({
  label,
  className,
  children,
  ...props
}: { label: string } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`shrink-0 rounded-xl p-2.5 text-slate transition-colors ${FOCUS_RING} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
