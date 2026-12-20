"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, FolderHeart, Globe, Loader2, Lock, Plus, Users, X } from "lucide-react";
import type { Visibility } from "@prisma/client";
import {
  addDrillToPlaylist,
  createPlaylist,
  getPlaylistIdsWithDrill,
  getUserPlaylists,
  removeDrillFromPlaylist,
} from "@/features/playlists/actions/playlists";

const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-primary/40";
const VISIBILITY_ICONS = { PRIVATE: Lock, TEAM: Users, PUBLIC: Globe };

interface PlaylistItem {
  id: string;
  title: string;
  visibility: Visibility;
  count: number;
  /** Enthält diesen Drill */
  isIncluded: boolean;
}

/**
 * Natives Popover: liegt über allem (auch im Dialog, ohne abgeschnitten zu werden) und
 * schließt bei ESC oder Klick daneben, ohne den Dialog darunter mitzuschließen.
 * Browser ohne CSS Anchor Positioning zeigen es in der Bildschirmmitte.
 */
/** `wide`: Knopf unter lg in voller Breite (der Aufrufer setzt ihn fest nach unten) */
export function PlaylistSelector({ drillId, wide = false }: { drillId: string; wide?: boolean }) {
  const [playlists, setPlaylists] = useState<PlaylistItem[] | null>(null); // null: lädt noch
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [toast, setToast] = useState<{ text: string } | null>(null); // Objekt: gleicher Text startet die Zeit neu

  async function load() {
    setError("");
    try {
      const [own, ids] = await Promise.all([getUserPlaylists(), getPlaylistIdsWithDrill(drillId)]);
      if (own.success && ids.success) {
        setPlaylists(
          own.playlists.map(({ id, title, visibility, count }) => ({
            id,
            title,
            visibility,
            count,
            isIncluded: ids.playlistIds.includes(id),
          }))
        );
        return;
      }
    } catch {
      // Netz weg: gleiche Meldung wie bei einem Serverfehler
    }
    setPlaylists((current) => current ?? []);
    setError("Playlists konnten nicht geladen werden.");
  }

  /** Mehrfach aufrufbar: Die Anzahl ändert sich nur, wenn der Haken wirklich wechselt */
  function setIncluded(playlistId: string, isIncluded: boolean) {
    setPlaylists(
      (current) =>
        current?.map((item) =>
          item.id === playlistId && item.isIncluded !== isIncluded
            ? { ...item, isIncluded, count: item.count + (isIncluded ? 1 : -1) }
            : item
        ) ?? null
    );
  }

  // Der Haken wechselt sofort, so lassen sich mehrere Playlists nacheinander antippen.
  // Next schickt die Actions der Reihe nach ab.
  async function toggle({ id, title, isIncluded }: Pick<PlaylistItem, "id" | "title" | "isIncluded">) {
    if (pendingIds.has(id)) return;
    const isAdding = !isIncluded;
    setPendingIds((current) => new Set(current).add(id));
    setError("");
    setIncluded(id, isAdding);

    const result = await (isAdding ? addDrillToPlaylist : removeDrillFromPlaylist)(id, drillId).catch(() => null);
    if (result?.success) {
      setIncluded(id, isAdding); // ein gleichzeitiges Laden kann den alten Stand gebracht haben
      setToast({ text: isAdding ? `Zu „${title}“ hinzugefügt` : `Aus „${title}“ entfernt` });
    } else {
      setIncluded(id, isIncluded);
      await load(); // z. B. in einem anderen Tab geändert oder gelöscht
      setError(result?.error ?? "Keine Verbindung. Bitte versuche es erneut.");
    }
    setPendingIds((current) => new Set([...current].filter((pendingId) => pendingId !== id)));
  }

  async function create(event: FormEvent) {
    event.preventDefault();
    const title = newTitle.trim();
    if (!title || isCreating) return;

    setIsCreating(true);
    setError("");
    const result = await createPlaylist(title).catch(() => null);
    setIsCreating(false);
    if (!result?.success) {
      setError(result?.error ?? "Keine Verbindung. Bitte versuche es erneut.");
      return;
    }

    const { id, visibility } = result.playlist;
    const playlist = { id, title, visibility, count: 0, isIncluded: false };
    setNewTitle("");
    setPlaylists((current) => [playlist, ...(current ?? []).filter((item) => item.id !== id)]);
    await toggle(playlist); // Wer hier eine Playlist anlegt, will den Drill darin haben
  }

  return (
    <>
      <button
        type="button"
        popoverTarget="playlist-popover"
        className={`flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white outline-none transition-colors [anchor-name:--playlist-trigger] hover:bg-navy focus-visible:ring-[3px] focus-visible:ring-primary/40 ${wide ? "max-lg:min-h-11 max-lg:w-full max-lg:justify-center max-lg:text-base" : ""}`}
      >
        <FolderHeart size={16} aria-hidden />
        Zu Playlist
      </button>

      <div
        id="playlist-popover"
        popover="auto"
        role="dialog"
        aria-label="Zu Playlist hinzufügen"
        onToggle={(event) => {
          if (event.newState === "open") load();
        }}
        className="m-auto w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-neutral/60 bg-white text-navy shadow-lg supports-[position-area:top]:m-2 supports-[position-area:top]:[position-anchor:--playlist-trigger] supports-[position-area:top]:[position-area:top_span-left] supports-[position-area:top]:[position-try-fallbacks:flip-block]"
      >
        <div className="flex items-center justify-between border-b border-neutral/40 py-2 pl-4 pr-2">
          <h3 className="text-sm font-bold">Zu Playlist hinzufügen</h3>
          <button
            type="button"
            popoverTarget="playlist-popover"
            popoverTargetAction="hide"
            aria-label="Auswahl schließen"
            className={`flex size-8 items-center justify-center rounded-full text-slate transition-colors max-lg:size-11 pointer-coarse:size-11 hover:bg-ice hover:text-navy ${FOCUS_RING}`}
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        <form onSubmit={create} className="flex items-center gap-2 border-b border-neutral/40 p-3">
          {/* Mobil 16px, sonst zoomt iOS beim Tippen hinein */}
          <input
            type="text"
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            aria-label="Titel der neuen Playlist"
            placeholder="Neue Playlist"
            maxLength={60}
            autoComplete="off"
            className={`min-w-0 flex-1 rounded-lg border border-neutral bg-white px-3 py-2 max-lg:min-h-11 pointer-coarse:min-h-11 text-base placeholder:text-slate md:text-sm ${FOCUS_RING}`}
          />
          <button
            type="submit"
            disabled={!newTitle.trim() || isCreating}
            aria-label="Playlist erstellen und Drill hinzufügen"
            title="Playlist erstellen und Drill hinzufügen"
            className={`flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-white max-lg:size-11 pointer-coarse:size-11 transition-colors hover:bg-navy disabled:bg-neutral disabled:text-slate ${FOCUS_RING}`}
          >
            {isCreating ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Plus size={16} aria-hidden />}
          </button>
        </form>

        {error && (
          <p role="alert" className="border-b border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800">
            {error}
          </p>
        )}

        <div className="max-h-64 overflow-y-auto overscroll-contain">
          {playlists === null ? (
            <p role="status" className="flex justify-center py-8">
              <Loader2 size={20} className="animate-spin text-slate" aria-hidden />
              <span className="sr-only">Playlists werden geladen…</span>
            </p>
          ) : playlists.length === 0 ? (
            !error && <p className="px-4 py-6 text-center text-sm text-slate">Noch keine Playlists</p>
          ) : (
            playlists.map((playlist) => {
              const { isIncluded } = playlist;
              const isPending = pendingIds.has(playlist.id);
              const VisibilityIcon = VISIBILITY_ICONS[playlist.visibility];
              return (
                <button
                  key={playlist.id}
                  type="button"
                  onClick={() => toggle(playlist)}
                  aria-pressed={isIncluded}
                  aria-busy={isPending}
                  className={`group flex w-full items-center gap-3 px-4 py-3 text-left max-lg:min-h-11 pointer-coarse:min-h-11 transition-colors hover:bg-ice/60 ${FOCUS_RING}`}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate">
                    <VisibilityIcon size={14} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{playlist.title}</span>
                    <span className="block text-xs text-slate">
                      {playlist.count} {playlist.count === 1 ? "Drill" : "Drills"}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                      isIncluded ? "border-primary bg-primary text-white" : "border-neutral text-primary group-hover:border-muted"
                    }`}
                  >
                    {isPending ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      isIncluded && <Check size={12} strokeWidth={3} />
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

/** Als manuelles Popover liegt die Meldung über Dialog und Auswahl und bleibt, wenn die Auswahl zugeht */
function Toast({ message, onDone }: { message: { text: string } | null; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.togglePopover(message !== null);
    if (!message) return;
    const timer = setTimeout(onDone, 3000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onDone ist bei jedem Rendern neu und würde die Zeit neu starten
  }, [message]);

  return (
    <>
      {/* Immer im Baum, sonst lesen Screenreader die erste Meldung nicht vor */}
      <span role="status" className="sr-only">
        {message?.text}
      </span>
      <div
        ref={ref}
        popover="manual"
        aria-hidden
        className="pointer-events-none inset-x-0 top-auto bottom-[calc(1.5rem+var(--spacing-bottomnav))] mx-auto max-w-[calc(100vw-2rem)] rounded-xl bg-navy px-4 py-3 text-sm font-semibold break-words text-white shadow-lg"
      >
        <span className="flex items-center gap-2">
          <Check size={16} className="shrink-0" />
          {message?.text}
        </span>
      </div>
    </>
  );
}
