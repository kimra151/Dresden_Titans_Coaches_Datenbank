"use server";

import { revalidatePath, updateTag } from "next/cache";
import { clerkClient } from "@clerk/nextjs/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { avatarError, NOTIFICATIONS, parseTeam, profileSchema, type NotificationKey } from "@/lib/profile";

// Alle Actions ändern nur den angemeldeten User, nie eine übergebene ID.
// Clerk zuerst, dann die DB: Der Webhook überschreibt die DB mit den Clerk-Werten.

export type ProfileResult = { success: true } | { success: false; error: string };

// Name und Avatar stehen auch in den gecachten Drills
function revalidateProfile() {
  updateTag("drills");
  revalidatePath("/profile");
}

export async function updateProfile(formData: FormData): Promise<ProfileResult> {
  try {
    const user = await requireUser();
    const input = profileSchema.safeParse(Object.fromEntries(formData));
    if (!input.success) return { success: false, error: input.error.issues[0].message };
    const { firstName, lastName, team } = input.data;

    const client = await clerkClient();
    await client.users.updateUser(user.clerkId, { firstName, lastName });
    await client.users.updateUserMetadata(user.clerkId, { publicMetadata: { team } });
    await prisma.user.update({
      where: { id: user.id },
      data: { name: [firstName, lastName].filter(Boolean).join(" "), team: parseTeam(team) },
    });

    revalidateProfile();
    return { success: true };
  } catch (error) {
    console.error("[updateProfile] Fehler:", error);
    return { success: false, error: "Profil konnte nicht gespeichert werden." };
  }
}

export async function updateAvatar(formData: FormData): Promise<ProfileResult> {
  try {
    const user = await requireUser();
    const file = formData.get("avatar");
    const invalid = avatarError(file);
    if (invalid) return { success: false, error: invalid };

    const client = await clerkClient();
    const { imageUrl } = await client.users.updateUserProfileImage(user.clerkId, { file: file as File });
    await prisma.user.update({ where: { id: user.id }, data: { avatar: imageUrl } });

    revalidateProfile();
    return { success: true };
  } catch (error) {
    console.error("[updateAvatar] Fehler:", error);
    return { success: false, error: "Bild konnte nicht hochgeladen werden." };
  }
}

export async function updateNotification(key: NotificationKey, enabled: boolean): Promise<ProfileResult> {
  try {
    const user = await requireUser();
    if (!Object.hasOwn(NOTIFICATIONS, key) || typeof enabled !== "boolean") {
      return { success: false, error: "Ungültige Einstellung." };
    }

    // Clerk führt Metadaten zusammen, die anderen Einstellungen bleiben also erhalten
    const client = await clerkClient();
    await client.users.updateUserMetadata(user.clerkId, {
      privateMetadata: { notifications: { [key]: enabled } },
    });

    revalidatePath("/profile");
    return { success: true };
  } catch (error) {
    console.error("[updateNotification] Fehler:", error);
    return { success: false, error: "Einstellung konnte nicht gespeichert werden." };
  }
}
