import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { AdminSystemSettings } from "@/components/admin/AdminSystemSettings";

export default async function AdminSettingsPage() {
  const { userId } = await auth();
  if (!userId) return notFound();

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user || user.role !== "ADMIN") return notFound();

  return (
    <div className="p-4 md:p-8 bg-ice min-h-screen">
      <div className="max-w-[1000px] mx-auto">
        <h1 className="text-3xl font-bold text-navy mb-6">System-Einstellungen</h1>
        <AdminSystemSettings />
      </div>
    </div>
  );
}