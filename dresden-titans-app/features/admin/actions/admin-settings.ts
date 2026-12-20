"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError, requireUser } from "@/features/auth/auth";
import { prisma } from "@/shared/lib/prisma";
import { CATEGORIES } from "@/features/drills/validation";
import { systemSettingsSchema } from "@/features/admin/validation";
import { CATEGORY_LABELS } from "@/features/drills/labels";

export type UpdateSettingsResult =
  | { success: true; savedAt: string }
  | { success: false; error: string; fieldErrors?: Record<string, string> };

/** `seenAt`: Stand, den der Admin vor sich hatte. Sonst schaltet ein alter Tab z. B. die Wartung unbemerkt wieder aus. */
export async function updateSystemSettings(input: unknown, seenAt: string): Promise<UpdateSettingsResult> {
  try {
    await requireUser("CAN_ADMIN");

    const parsed = systemSettingsSchema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0] ?? "")] ??= issue.message;
      return { success: false, error: "Bitte prüfe die markierten Felder.", fieldErrors };
    }

    const { activeCategories, announcementText, ...settings } = parsed.data;
    const data = { ...settings, announcementText: announcementText || null };
    const savedAt = new Date();
    const isSaved = await prisma.$transaction(async (tx) => {
      const { count } = await tx.systemSetting.updateMany({
        where: { id: "singleton", updatedAt: z.iso.datetime().parse(seenAt) },
        data: { ...data, updatedAt: savedAt },
      });
      if (count === 0) return false;
      for (const key of CATEGORIES) {
        const isActive = activeCategories.includes(key);
        await tx.categoryConfig.upsert({
          where: { key },
          update: { isActive },
          create: { key, isActive, label: CATEGORY_LABELS[key] },
        });
      }
      return true;
    });
    if (!isSaved) {
      return { success: false, error: "Die Einstellungen wurden inzwischen geändert. Bitte lade die Seite neu und trage deine Änderungen noch einmal ein." };
    }

    // Layout und alle Seiten lesen die Einstellungen
    revalidatePath("/", "layout");
    return { success: true, savedAt: savedAt.toISOString() };
  } catch (error) {
    return { success: false, error: actionError("updateSystemSettings", error, "Speichern fehlgeschlagen. Bitte versuche es noch einmal.") };
  }
}
