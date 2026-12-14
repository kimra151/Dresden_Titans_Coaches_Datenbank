import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CATEGORIES } from "@/lib/validations/drill";
import { AdminSystemSettings } from "@/components/admin/AdminSystemSettings";

export default async function AdminSettingsPage() {
  if ((await getCurrentUser())?.role !== "ADMIN") return notFound();

  // upsert legt die Zeile mit den Standardwerten an, falls es sie noch nicht gibt
  // Nacheinander: Speichert jemand dazwischen, ist updatedAt veraltet und das Überschreiben fällt auf
  const row = await prisma.systemSetting.upsert({ where: { id: "singleton" }, create: {}, update: {} });
  const inactive = await prisma.categoryConfig.findMany({ where: { isActive: false }, select: { key: true } });
  const inactiveKeys = inactive.map(({ key }) => key);

  return (
    <div className="p-4 md:p-8 bg-ice min-h-screen">
      <div className="max-w-[1000px] mx-auto">
        <h1 className="text-3xl font-bold text-navy mb-6">System-Einstellungen</h1>
        <AdminSystemSettings
          initialSeenAt={row.updatedAt.toISOString()}
          initial={{
            maintenanceMode: row.maintenanceMode,
            announcementActive: row.announcementActive,
            announcementText: row.announcementText ?? "",
            maxUploadSizeMB: row.maxUploadSizeMB,
            emailTemplateApproved: row.emailTemplateApproved,
            emailTemplateRejected: row.emailTemplateRejected,
            emailTemplateRevision: row.emailTemplateRevision,
            activeCategories: CATEGORIES.filter((key) => !inactiveKeys.includes(key)),
          }}
        />
      </div>
    </div>
  );
}
