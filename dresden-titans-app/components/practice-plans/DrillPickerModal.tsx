"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Plus, X } from "lucide-react";
import type { Category, Level } from "@prisma/client";
import { getDrills } from "@/lib/actions/drills";
import { defaultSort } from "@/lib/validations/drill";
import { getPlaylistWithDrills, getSharedPlaylists, getUserPlaylists } from "@/lib/actions/playlists";
import { ALL_CATEGORIES, CATEGORY_LABELS, LEVEL_LABELS } from "@/lib/utils/labels";
import { useAppSettings } from "@/components/AppSettingsContext";
import { FIELD, FOCUS_RING, ICON_BUTTON, SECONDARY } from "./styles";

interface PickerDrill {
  id: string;
  title: string;
  category: Category;
  duration: number;
  posterImage: string | null;
}

interface PickerPlaylist {
  id: string;
  title: string;
  count: number;
}

interface DrillPickerModalProps {
  onClose: () => void;
  /** Gibt eine Fehlermeldung zurück oder null, wenn die Drills im Plan sind */
  onAdd: (drillIds: string[]) => Promise<string | null>;
  existingDrillIds: string[];
}

const LOAD_ERROR = "Drills konnten nicht geladen werden.";

/** Drills aus der Bibliothek oder einer Playlist. Bleibt offen, damit sich mehrere nacheinander wählen lassen. */
export function DrillPickerModal({ onClose, onAdd, existingDrillIds }: DrillPickerModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [playlists, setPlaylists] = useState<{ own: PickerPlaylist[]; shared: PickerPlaylist[] }>({ own: [], shared: [] });
  const [playlistId, setPlaylistId] = useState(""); // leer: Bibliothek
  const [search, setSearch] = useState("");
  const { inactiveCategories } = useAppSettings();
  const [category, setCategory] = useState<Category | "ALL">("ALL");
  const [level, setLevel] = useState<Level | "ALL">("ALL");
  const [drills, setDrills] = useState<PickerDrill[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    Promise.all([getUserPlaylists(), getSharedPlaylists()])
      .then(([own, shared]) => {
        const filled = (result: typeof own | typeof shared) =>
          result.success ? result.playlists.filter(({ count }) => count > 0) : [];
        setPlaylists({ own: filled(own), shared: filled(shared) });
        if (!own.success || !shared.success) setError("Playlists konnten nicht geladen werden.");
      })
      .catch(() => setError("Playlists konnten nicht geladen werden."));
  }, []);

  useEffect(() => {
    let isOutdated = false;

    async function load() {
      if (playlistId) {
        const result = await getPlaylistWithDrills(playlistId);
        if (!result.success) throw new Error(result.error);
        return { drills: result.playlist.drills, total: result.playlist.drills.length };
      }
      // Filtern übernimmt der Server: Er durchsucht alle Drills, nicht nur die ersten 50
      const result = await getDrills({
        limit: 50,
        search: search || undefined,
        sort: defaultSort(search.trim()),
        category: category === "ALL" ? undefined : category,
        level: level === "ALL" ? undefined : level,
      });
      if (!result.success) throw new Error(result.error);
      return result.data;
    }

    const timer = setTimeout(
      async () => {
        setIsLoading(true);
        const result = await load().catch(() => null);
        if (isOutdated) return; // Auswahl hat sich inzwischen geändert
        setDrills(result?.drills ?? []);
        setTotal(result?.total ?? 0);
        setError(result ? "" : LOAD_ERROR);
        setIsLoading(false);
      },
      search && !playlistId ? 300 : 0
    );

    return () => {
      isOutdated = true;
      clearTimeout(timer);
    };
  }, [playlistId, search, category, level]);

  async function add(ids: string[]) {
    setError("");
    setIsAdding(true);
    setError((await onAdd(ids)) ?? "");
    setIsAdding(false);
  }

  const missingIds = drills.filter(({ id }) => !existingDrillIds.includes(id)).map(({ id }) => id);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Drills hinzufügen"
      onClose={() => {
        // Das Aufräumen des Effekts schließt auch, im Strict Mode gleich nach dem Öffnen
        if (dialogRef.current?.open === false) onClose();
      }}
      className="dialog-full md:h-[85dvh] md:w-[calc(100%-1.5rem)] md:max-w-3xl md:shadow-2xl"
    >
      <div className="flex h-full flex-col pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:px-0">
        <header className="flex shrink-0 items-center justify-between border-b border-neutral/60 pb-2 pl-5 pr-3 pt-[calc(0.5rem+env(safe-area-inset-top))] md:pt-2">
          <h2 className="font-montserrat text-lg font-bold">Drills hinzufügen</h2>
          <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Schließen" className={`${ICON_BUTTON} flex h-11 w-11 items-center justify-center`}>
            <X size={20} aria-hidden />
          </button>
        </header>

        <div className="grid shrink-0 gap-2 border-b border-neutral/60 p-4 sm:grid-cols-2">
          <select
            aria-label="Quelle"
            value={playlistId}
            onChange={(event) => setPlaylistId(event.target.value)}
            className={`sm:col-span-2 ${FIELD}`}
          >
            <option value="">Ganze Drill Library</option>
            <PlaylistOptions label="Meine Playlists" playlists={playlists.own} />
            <PlaylistOptions label="Geteilte Playlists" playlists={playlists.shared} />
          </select>
          {!playlistId && (
            <>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                maxLength={100}
                aria-label="Drills suchen"
                placeholder="Drills suchen…"
                className={`sm:col-span-2 ${FIELD}`}
              />
              <select
                aria-label="Kategorie"
                value={category}
                onChange={(event) => setCategory(event.target.value as Category | "ALL")}
                className={FIELD}
              >
                {ALL_CATEGORIES.filter(({ value }) => value === "ALL" || value === category || !inactiveCategories.includes(value)).map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              {/* LEVEL_LABELS enthält „Alle Level“ schon */}
              <select
                aria-label="Level"
                value={level}
                onChange={(event) => setLevel(event.target.value as Level)}
                className={FIELD}
              >
                {Object.entries(LEVEL_LABELS)
                  .toReversed()
                  .map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
              </select>
            </>
          )}
        </div>

        <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 px-5 pt-3">
          <p role="status" className="text-xs font-semibold text-slate">
            {isLoading
              ? "Wird geladen…"
              : total > drills.length
                ? `${drills.length} von ${total} Drills, Suche eingrenzen für mehr`
                : `${total} ${total === 1 ? "Drill" : "Drills"}`}
          </p>
          {playlistId && !isLoading && missingIds.length > 1 && (
            <button type="button" onClick={() => add(missingIds)} disabled={isAdding} className={SECONDARY}>
              <Plus size={16} aria-hidden /> Alle {missingIds.length} hinzufügen
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="px-5 pt-2 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:pb-4">
          {isLoading ? (
            <Loader2 size={24} className="mx-auto mt-12 animate-spin text-slate" aria-hidden />
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {drills.map((drill) => {
                const isAdded = existingDrillIds.includes(drill.id);
                return (
                  <li key={drill.id}>
                    <button
                      type="button"
                      onClick={() => add([drill.id])}
                      disabled={isAdded || isAdding}
                      className={`flex w-full items-center gap-3 rounded-xl border border-neutral/60 p-2.5 text-left transition-colors ${FOCUS_RING} ${
                        isAdded ? "bg-ice/60" : "hover:border-primary hover:bg-ice/40"
                      }`}
                    >
                      <span className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-ice">
                        {drill.posterImage && (
                          // eslint-disable-next-line @next/next/no-img-element -- Domain des Buckets steht noch nicht fest
                          <img src={drill.posterImage} alt="" loading="lazy" className="h-full w-full object-cover" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 break-words text-[13px] font-bold">{drill.title}</span>
                        <span className="block text-[11px] text-slate">
                          {CATEGORY_LABELS[drill.category]} · {drill.duration} Min
                        </span>
                      </span>
                      {isAdded ? (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-emerald-700">
                          <Check size={14} aria-hidden /> Im Plan
                        </span>
                      ) : (
                        <Plus size={18} className="shrink-0 text-primary" aria-hidden />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  );
}

function PlaylistOptions({ label, playlists }: { label: string; playlists: PickerPlaylist[] }) {
  if (playlists.length === 0) return null;
  return (
    <optgroup label={label}>
      {playlists.map(({ id, title, count }) => (
        <option key={id} value={id}>
          {title} ({count})
        </option>
      ))}
    </optgroup>
  );
}
