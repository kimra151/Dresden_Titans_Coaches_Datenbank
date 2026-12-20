"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Plus, X } from "lucide-react";
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from "@/components/ui/combobox";
import { DrillRowBody } from "@/features/playlists/components/DrillRowBody";
import type { Category, Level } from "@prisma/client";
import { getDrills } from "@/features/drills/actions/drills";
import { defaultSort } from "@/features/drills/validation";
import { getPlaylistWithDrills, getSharedPlaylists, getUserPlaylists } from "@/features/playlists/actions/playlists";
import { ALL_CATEGORIES, LEVEL_LABELS } from "@/features/drills/labels";
import { useAppSettings } from "@/features/shell/components/AppSettingsContext";
import { FIELD, FOCUS_RING, ICON_BUTTON, SECONDARY } from "./styles";

interface PickerDrill {
  id: string;
  title: string;
  category: Category;
  duration: number;
  posterImage: string | null;
  level?: Level; // Playlists liefern es nicht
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
  isDirty: boolean;
}

interface Source {
  id: string; // leer: Bibliothek
  label: string;
}

const LIBRARY: Source = { id: "", label: "Ganze Drill Library" };
const LOAD_ERROR = "Drills konnten nicht geladen werden.";

/** Drills aus der Bibliothek oder einer Playlist. Bleibt offen, damit sich mehrere nacheinander wählen lassen. */
export function DrillPickerModal({ onClose, onAdd, existingDrillIds, isDirty }: DrillPickerModalProps) {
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

  // Nach Gruppen für die Combobox. Die Objekte bleiben gleich, solange sich die Playlists nicht ändern.
  const sourceGroups = useMemo(() => {
    const toSources = (list: PickerPlaylist[]) => list.map(({ id, title, count }) => ({ id, label: `${title} (${count})` }));
    return [
      { value: "Bibliothek", items: [LIBRARY] },
      { value: "Meine Playlists", items: toSources(playlists.own) },
      { value: "Geteilte Playlists", items: toSources(playlists.shared) },
    ].filter(({ items }) => items.length > 0);
  }, [playlists]);
  const source = sourceGroups.flatMap(({ items }) => items).find(({ id }) => id === playlistId) ?? LIBRARY;

  const missingIds = drills.filter(({ id }) => !existingDrillIds.includes(id)).map(({ id }) => id);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Drills hinzufügen"
      onClose={() => {
        // Das Aufräumen des Effekts schließt auch, im Strict Mode gleich nach dem Öffnen
        if (dialogRef.current?.open === false) onClose();
      }}
      className="dialog-full md:h-[85dvh] md:w-[calc(100%-1.5rem)] md:max-w-3xl md:shadow-lg"
    >
      <div className="flex h-full flex-col pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:px-0">
        {/* Kopf, Suche und Quelle bleiben beim Scrollen der Liste stehen */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral/60 pb-2 pl-5 pr-3 pt-[calc(0.5rem+env(safe-area-inset-top))] md:pt-2">
          <div className="min-w-0">
            <h2 className="font-montserrat text-xl font-bold">Drills hinzufügen</h2>
            <p role="status" className="text-sm tabular-nums text-slate">
              {existingDrillIds.length} {existingDrillIds.length === 1 ? "Drill" : "Drills"} im Plan
              {isDirty && ", noch nicht gespeichert"}
            </p>
          </div>
          <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Schließen" className={ICON_BUTTON}>
            <X size={20} aria-hidden />
          </button>
        </header>

        <div className="grid shrink-0 gap-2 border-b border-neutral/60 p-4">
          {!playlistId && (
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              maxLength={100}
              aria-label="Drills suchen"
              placeholder="Drills suchen…"
              className={FIELD}
            />
          )}
          <Combobox
            items={sourceGroups}
            value={source}
            onValueChange={(next) => next && setPlaylistId(next.id)} // null kommt beim Leeren des Felds, die Quelle bleibt dann
            itemToStringLabel={(item) => item.label}
            isItemEqualToValue={(a, b) => a.id === b.id}
          >
            <ComboboxInput aria-label="Quelle" placeholder="Quelle wählen…" className="w-full" />
            <ComboboxContent>
              <ComboboxEmpty>Keine Quelle gefunden</ComboboxEmpty>
              <ComboboxList>
                {(group: (typeof sourceGroups)[number]) => (
                  <ComboboxGroup key={group.value} items={group.items}>
                    <ComboboxLabel>{group.value}</ComboboxLabel>
                    <ComboboxCollection>
                      {(item: Source) => (
                        <ComboboxItem key={item.id} value={item}>
                          {item.label}
                        </ComboboxItem>
                      )}
                    </ComboboxCollection>
                  </ComboboxGroup>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(1rem,env(safe-area-inset-bottom))]">
          {!playlistId && (
            <div className="grid grid-cols-2 gap-2 p-4 pb-0">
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
            </div>
          )}

          <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 px-5 py-2">
            <p role="status" className="text-sm text-slate">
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
            <p role="alert" className="px-5 pb-2 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}

          {isLoading ? (
            <Loader2 size={24} className="mx-auto mt-8 animate-spin text-slate" aria-hidden />
          ) : (
            <ul className="divide-y divide-neutral/60 border-y border-neutral/60">
              {drills.map((drill) => {
                const isAdded = existingDrillIds.includes(drill.id);
                return (
                  <li key={drill.id}>
                    <button
                      type="button"
                      onClick={() => add([drill.id])}
                      disabled={isAdded || isAdding}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors max-lg:min-h-11 pointer-coarse:min-h-11 ${FOCUS_RING} focus-visible:ring-inset ${
                        isAdded ? "bg-ice/60" : "hover:bg-ice/40"
                      }`}
                    >
                      <DrillRowBody drill={drill} />
                      {isAdded ? (
                        <span className="inline-flex shrink-0 items-center gap-1 text-sm text-emerald-700">
                          <Check size={16} aria-hidden /> Im Plan
                        </span>
                      ) : (
                        <Plus size={20} className="shrink-0 text-primary" aria-label="Hinzufügen" role="img" />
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

