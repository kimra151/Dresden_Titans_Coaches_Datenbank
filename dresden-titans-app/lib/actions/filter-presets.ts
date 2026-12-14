"use server";

import { requireUser } from "@/lib/auth";
import { filterPresetSchema, MAX_PRESETS, type FilterPreset } from "@/lib/filter-presets";
import { prisma } from "@/lib/prisma";
import { parseRole, roleHas } from "@/lib/roles";
import { idSchema } from "@/lib/validations/training";

export interface SharedPresets {
  shared: (FilterPreset & { id: string })[];
  /** Zeitpunkt der Abfrage: Die Zurück-Taste bringt sonst einen älteren Stand zurück */
  loadedAt: number;
  canManage: boolean;
}

// Die Actions liefern den neuen Stand selbst, statt die Seite mit refresh() neu zu laden.
// Das blieb auf /drills (Next 16.2.10) oft hängen, die Änderung war dann nicht zu sehen.
type PresetResult = ({ success: true } & Pick<SharedPresets, "shared" | "loadedAt">) | { success: false; error: string };

function toFailure(action: string, error: unknown, fallback: string): PresetResult {
  const code = error instanceof Error ? error.message : "";
  if (code === "UNAUTHORIZED") return { success: false, error: "Nicht authentifiziert." };
  if (code === "FORBIDDEN") return { success: false, error: "Dafür fehlt dir die Berechtigung." };
  console.error(`[${action}] Fehler:`, error);
  return { success: false, error: fallback };
}

async function loadPresets(): Promise<Pick<SharedPresets, "shared" | "loadedAt">> {
  const loadedAt = Date.now();
  const rows = await prisma.filterPreset.findMany({ orderBy: { createdAt: "asc" }, take: MAX_PRESETS });
  return {
    loadedAt,
    // Erneut prüfen: Eine Kategorie von damals kann es heute nicht mehr geben
    shared: rows.flatMap(({ id, ...row }) => {
      const { data } = filterPresetSchema.safeParse(row);
      return data ? { id, ...data } : [];
    }),
  };
}

/** Schnellfilter für alle Coaches. Scheitert das Laden, fehlen nur sie und nicht die ganze Bibliothek. */
export async function getFilterPresets(): Promise<SharedPresets> {
  try {
    const user = await requireUser();
    return { ...(await loadPresets()), canManage: roleHas(parseRole(user.role), "CAN_ADMIN") };
  } catch (error) {
    console.error("[getFilterPresets] Fehler:", error);
    return { shared: [], loadedAt: 0, canManage: false };
  }
}

/** Legt einen Schnellfilter an. Gibt es den Namen schon, wird dieser ersetzt. */
export async function saveFilterPreset(input: FilterPreset): Promise<PresetResult> {
  try {
    await requireUser("CAN_ADMIN");

    const { data, error } = filterPresetSchema.safeParse(input);
    if (!data) return { success: false, error: error.issues[0].message };

    const existing = await prisma.filterPreset.findFirst({
      where: { name: { equals: data.name, mode: "insensitive" } },
      select: { id: true },
    });
    if (existing) {
      await prisma.filterPreset.update({ where: { id: existing.id }, data });
    } else {
      if ((await prisma.filterPreset.count()) >= MAX_PRESETS) {
        return { success: false, error: `Mehr als ${MAX_PRESETS} Schnellfilter gehen nicht. Lösche zuerst einen.` };
      }
      await prisma.filterPreset.create({ data });
    }

    return { success: true, ...(await loadPresets()) };
  } catch (error) {
    return toFailure("saveFilterPreset", error, "Der Schnellfilter konnte nicht gespeichert werden.");
  }
}

export async function deleteFilterPreset(id: string): Promise<PresetResult> {
  try {
    await requireUser("CAN_ADMIN");
    if (!idSchema.safeParse(id).success) return { success: false, error: "Ungültige Anfrage." };
    // deleteMany: Hat ihn ein anderer Admin schon gelöscht, ist das kein Fehler
    await prisma.filterPreset.deleteMany({ where: { id } });
    return { success: true, ...(await loadPresets()) };
  } catch (error) {
    return toFailure("deleteFilterPreset", error, "Der Schnellfilter konnte nicht gelöscht werden.");
  }
}
