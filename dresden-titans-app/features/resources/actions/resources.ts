"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError, requireUser } from "@/features/auth/auth";
import { prisma } from "@/shared/lib/prisma";
import { parseRole, roleHas } from "@/features/auth/roles";
import {
  CATEGORIES,
  MAX_RESOURCES,
  RESOURCE_KINDS,
  resourceSchema,
  type ResourceInput,
} from "@/features/resources/resources";
import { idSchema } from "@/features/practice-plans/validation";
import type { ResourceCategory, ResourceKind } from "@prisma/client";

export interface ResourceItem {
  id: string;
  kind: ResourceKind;
  category: ResourceCategory;
  title: string;
  description: string | null;
  source: string | null;
  duration: number | null;
  url: string | null;
  /** Vom angemeldeten User als gesehen markiert */
  seen: boolean;
}

export type ResourcesResult =
  | {
      success: true;
      items: ResourceItem[];
      canManage: boolean;
      truncated: boolean;
      /** Zeitpunkt der Abfrage, siehe components/resources/fresh.ts */
      loadedAt: number;
    }
  | { success: false; error: string; loadedAt: number };

export type ResourceResult =
  | { success: true; resource: ResourceItem; canManage: boolean; loadedAt: number }
  | { success: false; error: string; code: "NOT_FOUND" | "ERROR" };

type Done = { success: true } | { success: false; error: string };

const querySchema = z.object({
  scope: z.enum(["resources", "masterclasses"]),
  search: z.string().max(100).default(""),
  kind: z.enum(RESOURCE_KINDS as [string, ...string[]]).optional(),
  category: z.enum(CATEGORIES).optional(),
  unseen: z.boolean().default(false),
});

// Das Ergebnis hängt vom User ab (seen): nie über einen gemeinsamen Cache laufen lassen
const select = (userId: string) =>
  ({
    id: true,
    kind: true,
    category: true,
    title: true,
    description: true,
    source: true,
    duration: true,
    url: true,
    seenBy: { where: { userId }, select: { userId: true }, take: 1 },
  }) as const;

function toItem({
  seenBy,
  ...rest
}: Omit<ResourceItem, "seen"> & { seenBy: unknown[] }): ResourceItem {
  return { ...rest, seen: seenBy.length > 0 };
}

/** Liste einer der beiden Seiten. Kaputte Argumente ergeben ein Fehlerergebnis. */
export async function getResources(input: unknown): Promise<ResourcesResult> {
  const loadedAt = Date.now();
  try {
    const user = await requireUser();
    const parsed = querySchema.safeParse(input);
    if (!parsed.success) return { success: false, loadedAt, error: "Ungültige Anfrage." };
    const { scope, search, kind, category, unseen } = parsed.data;

    const rows = await prisma.resource.findMany({
      where: {
        kind:
          scope === "masterclasses"
            ? "CLINIC"
            : kind
              ? (kind as ResourceKind)
              : { not: "CLINIC" },
        category,
        ...(unseen && scope === "masterclasses"
          ? { seenBy: { none: { userId: user.id } } }
          : {}),
        ...(search.trim()
          ? {
              OR: ["title", "description", "source"].map((field) => ({
                [field]: {
                  contains: search.trim(),
                  mode: "insensitive" as const,
                },
              })),
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      // ponytail: feste Obergrenze statt Seitenwechsel. Mehr als MAX_RESOURCES Einträge je Seite? Dann Pagination wie bei /drills.
      take: MAX_RESOURCES + 1,
      select: select(user.id),
    });

    return {
      success: true,
      loadedAt,
      items: rows.slice(0, MAX_RESOURCES).map(toItem),
      truncated: rows.length > MAX_RESOURCES,
      canManage: roleHas(parseRole(user.role), "CAN_ADMIN"),
    };
  } catch (error) {
    return {
      success: false,
      loadedAt,
      error: actionError(
        "getResources",
        error,
        "Die Einträge konnten nicht geladen werden.",
      ),
    };
  }
}

export async function getResource(id: string): Promise<ResourceResult> {
  try {
    const user = await requireUser();
    if (!idSchema.safeParse(id).success)
      return {
        success: false,
        error: "Eintrag nicht gefunden.",
        code: "NOT_FOUND",
      };
    const loadedAt = Date.now();
    const row = await prisma.resource.findUnique({
      where: { id },
      select: select(user.id),
    });
    if (!row)
      return {
        success: false,
        error: "Eintrag nicht gefunden.",
        code: "NOT_FOUND",
      };
    return {
      success: true,
      loadedAt,
      resource: toItem(row),
      canManage: roleHas(parseRole(user.role), "CAN_ADMIN"),
    };
  } catch (error) {
    return {
      success: false,
      code: "ERROR",
      error: actionError(
        "getResource",
        error,
        "Der Eintrag konnte nicht geladen werden.",
      ),
    };
  }
}

function refresh() {
  // Mit "layout" auch die Detailseiten
  revalidatePath("/resources", "layout");
  revalidatePath("/masterclasses", "layout");
}

/** Legt einen Eintrag an (id = null) oder ändert ihn */
export async function saveResource(
  id: string | null,
  input: ResourceInput,
): Promise<Done & { id?: string }> {
  try {
    await requireUser("CAN_ADMIN");
    if (id !== null && !idSchema.safeParse(id).success)
      return { success: false, error: "Ungültige Anfrage." };
    const { data, error } = resourceSchema.safeParse(input);
    if (!data) return { success: false, error: error.issues[0].message };

    if (id === null) {
      const created = await prisma.resource.create({
        data,
        select: { id: true },
      });
      refresh();
      return { success: true, id: created.id };
    }
    // updateMany: Hat ein anderer Admin den Eintrag gelöscht, ist das kein Absturz
    const { count } = await prisma.resource.updateMany({ where: { id }, data });
    if (count === 0)
      return {
        success: false,
        error:
          "Dieser Eintrag wurde inzwischen gelöscht. Schließe das Fenster und lade die Seite neu.",
      };
    refresh();
    return { success: true, id };
  } catch (error) {
    return {
      success: false,
      error: actionError(
        "saveResource",
        error,
        "Der Eintrag konnte nicht gespeichert werden.",
      ),
    };
  }
}

export async function deleteResource(id: string): Promise<Done> {
  try {
    await requireUser("CAN_ADMIN");
    if (!idSchema.safeParse(id).success)
      return { success: false, error: "Ungültige Anfrage." };
    // deleteMany: Schon gelöscht ist kein Fehler
    await prisma.resource.deleteMany({ where: { id } });
    refresh();
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: actionError(
        "deleteResource",
        error,
        "Der Eintrag konnte nicht gelöscht werden.",
      ),
    };
  }
}

/** Markiert eine Fortbildung für den angemeldeten User, wiederholbar ohne Fehler. Gibt den neuen Stand zurück. */
export async function setResourceSeen(
  id: string,
  seen: boolean,
): Promise<Done & { seen?: boolean }> {
  try {
    const user = await requireUser();
    if (!idSchema.safeParse(id).success || typeof seen !== "boolean")
      return { success: false, error: "Ungültige Anfrage." };
    const resource = await prisma.resource.findUnique({
      where: { id },
      select: { kind: true },
    });
    if (!resource)
      return {
        success: false,
        error: "Dieser Eintrag wurde inzwischen gelöscht.",
      };
    if (resource.kind !== "CLINIC")
      return {
        success: false,
        error: "Nur Fortbildungen lassen sich als gesehen markieren.",
      };

    const key = { userId: user.id, resourceId: id };
    if (seen) {
      await prisma.resourceSeen.upsert({
        where: { userId_resourceId: key },
        create: key,
        update: {},
      });
    } else {
      await prisma.resourceSeen.deleteMany({ where: key });
    }
    revalidatePath("/masterclasses", "layout");
    return { success: true, seen };
  } catch (error) {
    return {
      success: false,
      error: actionError(
        "setResourceSeen",
        error,
        "Das hat nicht geklappt. Bitte versuche es noch einmal.",
      ),
    };
  }
}
