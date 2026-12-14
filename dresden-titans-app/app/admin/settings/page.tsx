import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AdminSystemSettings } from "@/components/admin/AdminSystemSettings";

export default async function AdminSettingsPage() {
  if ((await getCurrentUser())?.role !== "ADMIN") return notFound();

  return (
    <div className="p-4 md:p-8 bg-ice min-h-screen">
      <div className="max-w-[1000px] mx-auto">
        <h1 className="text-3xl font-bold text-navy mb-6">System-Einstellungen</h1>
        <AdminSystemSettings />
      </div>
    </div>
  );
}