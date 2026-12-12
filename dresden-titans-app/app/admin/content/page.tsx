import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { AdminContentTable } from "@/components/admin/AdminContentTable";

export default async function AdminContentPage() {
  const { userId } = await auth();
  if (!userId) return notFound();

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user || user.role !== "ADMIN") return notFound();

  return (
    <div className="p-4 md:p-8 bg-ice min-h-screen">
      <div className="max-w-[1400px] mx-auto">
        <h1 className="text-3xl font-bold text-navy mb-6">Content Verwaltung</h1>
        <AdminContentTable />
      </div>
    </div>
  );
}