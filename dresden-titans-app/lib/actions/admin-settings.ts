"use server";

import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

async function checkAdmin() {
  const { userId } = await auth();
  if (!userId) throw new Error("UNAUTHORIZED");
  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user || user.role !== "ADMIN") throw new Error("FORBIDDEN");
}

// App-weites Caching der Settings (greift in <1ms)
export const getSystemSettings = unstable_cache(
  async () => {
    let settings = await prisma.systemSetting.findUnique({
      where: { id: "singleton" },
    });
    if (!settings) {
      settings = await prisma.systemSetting.create({ data: { id: "singleton" } });
    }
    return settings;
  },
  ["system-settings"],
  { revalidate: 10, tags: ["system-settings"] }
);

export async function getAdminSettingsData() {
  try {
    await checkAdmin();
    const [settings, categories] = await Promise.all([
      getSystemSettings(),
      prisma.categoryConfig.findMany()
    ]);
    return { success: true, settings, categories };
  } catch (error) {
    return { success: false, error: "Fehler beim Laden." };
  }
}

export async function updateSystemSettings(formData: FormData) {
  try {
    await checkAdmin();
    
    const data = {
      maintenanceMode: formData.get("maintenanceMode") === "on",
      announcementActive: formData.get("announcementActive") === "on",
      announcementText: formData.get("announcementText") as string,
      maxUploadSizeMB: parseInt(formData.get("maxUploadSizeMB") as string),
      allowedUploadFormats: (formData.get("allowedUploadFormats") as string).split(",").map(s => s.trim()),
      emailTemplateApproved: formData.get("emailTemplateApproved") as string,
      emailTemplateRejected: formData.get("emailTemplateRejected") as string,
      emailTemplateInvite: formData.get("emailTemplateInvite") as string,
    };

    await prisma.systemSetting.upsert({
      where: { id: "singleton" },
      update: data,
      create: { id: "singleton", ...data },
    });

    // Cache app-weit sofort zerstören!
    revalidateTag("system-settings");
    revalidatePath("/admin/settings");
    revalidatePath("/"); // Startseite aktualisieren (Wartungsmodus/Banner)

    return { success: true };
  } catch (error) {
    return { success: false, error: "Speichern fehlgeschlagen." };
  }
}

export async function toggleCategoryStatus(key: string, currentlyActive: boolean) {
  try {
    await checkAdmin();
    await prisma.categoryConfig.upsert({
      where: { key },
      update: { isActive: !currentlyActive },
      create: { key, isActive: false, label: key },
    });
    
    revalidateTag("drills"); // Drill Cache neu laden, damit Filter verschwinden
    revalidatePath("/drills");
    revalidatePath("/admin/settings");
    
    return { success: true };
  } catch (error) {
    return { success: false, error: "Kategorie konnte nicht geändert werden." };
  }
}