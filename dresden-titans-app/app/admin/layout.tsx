import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/features/auth/auth";

// Gilt für alle /admin/*-Routen. Die Server Actions prüfen zusätzlich selbst.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  if ((await getCurrentUser())?.role !== "ADMIN") return notFound();

  return <>{children}</>;
}
