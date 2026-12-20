"use client";

import { useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { BookmarkPlus, Loader2, X } from "lucide-react";
import { deleteFilterPreset, saveFilterPreset, type SharedPresets } from "@/features/drills/actions/filter-presets";
import {
  deleteSearch,
  isSameName,
  parsePresets,
  PRESET_NAME_MAX,
  presetQuery,
  readSavedSearches,
  saveSearch,
  subscribeSavedSearches,
  type FilterPreset,
} from "@/features/drills/filter-presets";
import type { DrillFilters } from "@/features/drills/validation";
import { ALL_SUBCATEGORIES, CATEGORY_LABELS, LEVEL_LABELS, SORT_LABELS } from "@/features/drills/labels";
import { FIELD, OFFLINE, PRIMARY, SECONDARY } from "@/features/practice-plans/components/styles";

const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";

interface FilterPresetsProps extends SharedPresets {
  filters: DrillFilters;
  /** Leerer Query: alle Filter zurücksetzen */
  onApply: (query: string) => void;
  /** Der zuletzt benutzte Knopf ist verschwunden, der Fokus braucht einen neuen Platz */
  onFocusLost: () => void;
}

/** Schnellfilter vom Admin und eigene gespeicherte Suchen, je ein Knopf */
export function FilterPresets({ canManage, filters, onApply, onFocusLost, ...loaded }: FilterPresetsProps) {
  // Der neueste Stand gewinnt, egal ob von der Seite oder aus der letzten Änderung
  const [latest, setLatest] = useState(loaded);
  if (loaded.loadedAt > latest.loadedAt) setLatest(loaded);
  const { shared } = latest;

  const raw = useSyncExternalStore(subscribeSavedSearches, readSavedSearches, () => null);
  const own = useMemo(() => parsePresets(raw), [raw]);

  const dialogRef = useRef<HTMLDialogElement>(null);
  // Zählt die Öffnungen: Als key beginnt das Formular jedes Mal mit frischem Vorschlag
  const [openCount, setOpenCount] = useState(0);
  const [isPending, setIsPending] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [removeError, setRemoveError] = useState("");

  const query = presetQuery(filters);
  const isOwn = own.some((preset) => preset.query === query);
  const isShared = shared.some((preset) => preset.query === query);
  // Ein Admin darf seine eigene Suche danach noch für alle freigeben
  const canSave = query !== "" && !isShared && (canManage || !isOwn);

  function openDialog() {
    setSaveError("");
    setRemoveError("");
    setOpenCount((count) => count + 1);
    dialogRef.current?.showModal();
  }

  /** Führt eine Action aus und gibt ihre Fehlermeldung zurück, null bei Erfolg */
  async function run(action: () => ReturnType<typeof saveFilterPreset>): Promise<string | null> {
    setIsPending(true);
    const result = await action().catch(() => OFFLINE);
    setIsPending(false);
    if (!result.success) return result.error;
    setLatest(result);
    return null;
  }

  async function save(preset: FilterPreset, forAll: boolean) {
    setSaveError("");
    const message = forAll ? await run(() => saveFilterPreset(preset)) : saveSearch(preset);
    if (message) return setSaveError(message);
    dialogRef.current?.close();
    onFocusLost();
  }

  function removeOwn({ name }: FilterPreset) {
    if (!confirm(`Gespeicherte Suche „${name}“ löschen?`)) return;
    const message = deleteSearch(name);
    setRemoveError(message ?? "");
    if (!message) onFocusLost();
  }

  async function removeShared({ id, name }: SharedPresets["shared"][number]) {
    if (!confirm(`Schnellfilter „${name}“ für alle Coaches löschen?`)) return;
    setRemoveError("");
    const message = await run(() => deleteFilterPreset(id));
    if (message) setRemoveError(message);
    else onFocusLost();
  }

  return (
    <div
      aria-busy={isPending}
      className={`flex flex-col items-start gap-2 px-1 ${shared.length || own.length || canSave || removeError ? "mt-3" : ""}`}
    >
      {shared.length > 0 && (
        <PresetRow
          label="Schnellfilter"
          presets={shared}
          activeQuery={query}
          onApply={onApply}
          onRemove={canManage ? removeShared : undefined}
        />
      )}
      {own.length > 0 && (
        <PresetRow label="Meine Suchen" presets={own} activeQuery={query} onApply={onApply} onRemove={removeOwn} />
      )}
      {canSave && (
        <button
          type="button"
          onClick={openDialog}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-white hover:text-navy max-lg:min-h-11 pointer-coarse:min-h-11 ${FOCUS_RING}`}
        >
          <BookmarkPlus size={14} aria-hidden />
          Suche speichern
        </button>
      )}
      {removeError && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {removeError}
        </p>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="save-search-title"
        className="sheet p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:max-w-sm md:shadow-lg"
      >
        {openCount > 0 && (
          <SaveForm
            key={openCount}
            filters={filters}
            own={own}
            shared={shared}
            canManage={canManage}
            isOwn={isOwn}
            isSaving={isPending}
            error={saveError}
            onSave={(name, forAll) => save({ name, query }, forAll)}
            onCancel={() => dialogRef.current?.close()}
          />
        )}
      </dialog>
    </div>
  );
}

function PresetRow<T extends FilterPreset>({
  label,
  presets,
  activeQuery,
  onApply,
  onRemove,
}: {
  label: string;
  presets: T[];
  activeQuery: string;
  onApply: (query: string) => void;
  onRemove?: (preset: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex w-full items-start gap-2">
      <span className="shrink-0 text-xs leading-8 text-slate max-lg:leading-[2.75rem] pointer-coarse:leading-[2.75rem]" aria-hidden>
        {label}:
      </span>
      {/* Am Handy eine Zeile zum Wischen, sonst schieben viele Presets die Treffer aus dem Bild */}
      <div className="-m-1 flex min-w-0 gap-2 overflow-x-auto p-1 md:flex-wrap">
        {presets.map((preset) => {
          const isActive = preset.query === activeQuery;
          return (
            <span
              key={preset.name}
              className={`inline-flex shrink-0 items-center rounded-lg border text-xs font-bold transition-colors ${
                isActive
                  ? "border-transparent bg-navy text-white"
                  : "border-neutral/80 bg-white text-slate hover:border-primary/40 hover:text-navy"
              }`}
            >
              <button
                type="button"
                aria-pressed={isActive}
                // Noch einmal antippen schaltet wieder aus
                onClick={() => onApply(isActive ? "" : preset.query)}
                className={`rounded-lg py-1.5 pl-3 max-lg:min-h-11 pointer-coarse:min-h-11 ${onRemove ? "pr-1" : "pr-3"} ${FOCUS_RING}`}
              >
                {preset.name}
              </button>
              {onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(preset)}
                  aria-label={`${preset.name} löschen`}
                  className={`flex items-center justify-center rounded-lg p-2 opacity-70 transition-opacity hover:opacity-100 max-lg:min-h-11 max-lg:min-w-11 pointer-coarse:min-h-11 pointer-coarse:min-w-11 ${FOCUS_RING}`}
                >
                  <X size={12} aria-hidden />
                </button>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function SaveForm({
  filters,
  own,
  shared,
  canManage,
  isOwn,
  isSaving,
  error,
  onSave,
  onCancel,
}: {
  filters: DrillFilters;
  own: FilterPreset[];
  shared: FilterPreset[];
  canManage: boolean;
  isOwn: boolean;
  isSaving: boolean;
  error: string;
  onSave: (name: string, forAll: boolean) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(() => suggestName(filters));
  const [forAll, setForAll] = useState(canManage && isOwn);
  const replaced = (forAll ? shared : own).find((preset) => isSameName(preset.name, name));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(name, forAll);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h2 id="save-search-title" className="font-montserrat text-xl font-bold">
        Suche speichern
      </h2>
      <label className="block text-xs font-bold text-slate">
        Name
        <input
          autoFocus
          required
          maxLength={PRESET_NAME_MAX}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onFocus={(event) => event.target.select()}
          className={`mt-1 ${FIELD}`}
        />
      </label>
      {canManage && (
        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={forAll}
            onChange={(event) => setForAll(event.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          Als Schnellfilter für alle Coaches
        </label>
      )}
      <p role="status" className="text-xs text-slate">
        {replaced
          ? `Ersetzt „${replaced.name}“.`
          : forAll
            ? "Alle Coaches sehen ihn in der Bibliothek."
            : "Nur für dich, auf diesem Gerät."}
      </p>
      {error && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={`${SECONDARY} min-h-11`}>
          Abbrechen
        </button>
        <button type="submit" disabled={isSaving} className={`${PRIMARY} min-h-11`}>
          {isSaving && <Loader2 size={16} className="animate-spin" aria-hidden />}
          Speichern
        </button>
      </div>
    </form>
  );
}

/** Namensvorschlag aus den gewählten Filtern, zum Beispiel „Defense, 3 v 3, JBBL (U16)“ */
function suggestName(filters: DrillFilters): string {
  const parts = [
    filters.search,
    filters.category && CATEGORY_LABELS[filters.category],
    ...ALL_SUBCATEGORIES.filter(({ value }) => filters.subcategories.includes(value)).map(({ label }) => label),
    filters.level && LEVEL_LABELS[filters.level],
    filters.favorites && "Favoriten",
  ].filter(Boolean);
  return (parts.join(", ") || SORT_LABELS[filters.sort]).slice(0, PRESET_NAME_MAX).trim();
}
