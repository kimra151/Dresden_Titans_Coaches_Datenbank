import { z } from "zod";
import { drillFiltersToQuery } from "@/features/drills/filters";
import { drillUrlSchema, type DrillFilters } from "@/features/drills/validation";

export const PRESET_NAME_MAX = 40;
/** Gilt für die eigenen Suchen und für die Schnellfilter jeweils einzeln */
export const MAX_PRESETS = 20;

/** Was ein Preset speichert: alle Filter und die Sortierung, aber weder Seite noch Ansicht */
export function presetQuery(filters: DrillFilters): string {
  return drillFiltersToQuery({ ...filters, page: 1, view: "grid" });
}

/** Alle Filter eines Presets. Nicht gesetzte stehen ausdrücklich auf undefined, damit sie alte überschreiben. */
export function presetFilters(query: string): DrillFilters {
  return {
    category: undefined,
    level: undefined,
    ...drillUrlSchema.parse(Object.fromEntries(new URLSearchParams(query))),
  };
}

export const filterPresetSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Bitte gib einen Namen ein.")
    .max(PRESET_NAME_MAX, `Der Name darf höchstens ${PRESET_NAME_MAX} Zeichen haben.`),
  // Einheitliche Schreibweise, damit sich Presets mit den aktuellen Filtern vergleichen lassen.
  // Werte, die es nicht (mehr) gibt, fallen dabei weg.
  query: z
    .string()
    .max(1500)
    .transform((query) => presetQuery(presetFilters(query)))
    .refine((query) => query !== "", "Wähle zuerst mindestens einen Filter."),
});

export type FilterPreset = z.output<typeof filterPresetSchema>;

export const isSameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Gleicher Name ersetzt den Eintrag an seinem Platz, sonst kommt er ans Ende */
export function upsertPreset(list: FilterPreset[], preset: FilterPreset): FilterPreset[] {
  const exists = list.some(({ name }) => isSameName(name, preset.name));
  return exists ? list.map((entry) => (isSameName(entry.name, preset.name) ? preset : entry)) : [...list, preset];
}

/** Liest die gespeicherten Suchen. Kaputte Einträge fallen weg, der Rest bleibt. */
export function parsePresets(raw: string | null): FilterPreset[] {
  try {
    const list: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(list)) return [];
    return list.flatMap((entry) => filterPresetSchema.safeParse(entry).data ?? []).slice(0, MAX_PRESETS);
  } catch {
    return [];
  }
}

// ═══════════════════════════════════════════════════════════
// „MEINE SUCHEN“: nur in diesem Browser gespeichert
// ═══════════════════════════════════════════════════════════

const KEY = "dt-saved-drill-searches";

export function readSavedSearches(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // Speicher gesperrt
  }
}

/** Für useSyncExternalStore: "storage" meldet nur Änderungen aus anderen Tabs, KEY die eigenen */
export function subscribeSavedSearches(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(KEY, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(KEY, onChange);
  };
}

/** Gibt eine Fehlermeldung zurück, null heißt gespeichert */
function write(list: FilterPreset[]): string | null {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    return "Dein Browser lässt das Speichern nicht zu.";
  }
  window.dispatchEvent(new Event(KEY));
  return null;
}

export function saveSearch(input: FilterPreset): string | null {
  const { data: preset, error } = filterPresetSchema.safeParse(input);
  if (!preset) return error.issues[0].message;
  const list = upsertPreset(parsePresets(readSavedSearches()), preset);
  if (list.length > MAX_PRESETS) return `Mehr als ${MAX_PRESETS} Suchen gehen nicht. Lösche zuerst eine.`;
  return write(list);
}

export function deleteSearch(name: string): string | null {
  return write(parsePresets(readSavedSearches()).filter((preset) => !isSameName(preset.name, name)));
}
