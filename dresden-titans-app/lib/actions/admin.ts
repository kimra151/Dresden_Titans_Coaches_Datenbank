"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

// Route Guard für Admins
async function checkAdmin() {
  const { userId } = await auth();
  if (!userId) throw new Error("UNAUTHORIZED");
  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user || user.role !== "ADMIN") throw new Error("FORBIDDEN");
}

// ═══════════════════════════════════════════════════════════
// DATEN ABRUFEN (Mit Filter, Sortierung & Pagination)
// ═══════════════════════════════════════════════════════════
export async function getAdminDrills(params: {
  page: number;
  limit: number;
  status?: string;
  category?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  showTrashed?: boolean;
}) {
  try {
    await checkAdmin();
    
    const { page, limit, status, category, search, sortBy, sortOrder, showTrashed } = params;
    const skip = (page - 1) * limit;

    const where: Prisma.DrillWhereInput = {
      deletedAt: showTrashed ? { not: null } : null,
      AND: [
        status ? { status: status as any } : {},
        category ? { category: category as any } : {},
        search ? { title: { contains: search, mode: "insensitive" } } : {},
      ],
    };

    // Sichere Sortierung (verhindert SQL Injection durch willkürliche Strings)
    const validSortFields = ["title", "createdAt", "views", "status", "category"];
    const orderBy: Prisma.DrillOrderByWithRelationInput = {
      [validSortFields.includes(sortBy || "") ? sortBy! : "createdAt"]: sortOrder || "desc",
    };

    const [drills, total] = await Promise.all([
      prisma.drill.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: { author: { select: { name: true } } },
      }),
      prisma.drill.count({ where }),
    ]);

    return {
      success: true,
      data: drills.map(d => ({ ...d, createdAt: d.createdAt.toISOString() })),
      pagination: { total, totalPages: Math.ceil(total / limit), page },
    };
  } catch (error) {
    console.error("[getAdminDrills] Fehler:", error);
    return { success: false, error: "Fehler beim Laden der Drills." };
  }
}

// ═══════════════════════════════════════════════════════════
// INLINE UPDATE (Titel, Kategorie, Level)
// ═══════════════════════════════════════════════════════════
export async function inlineUpdateDrill(id: string, field: string, value: string) {
  try {
    await checkAdmin();
    
    const validFields = ["title", "category", "level"];
    if (!validFields.includes(field)) throw new Error("Invalid field");

    await prisma.drill.update({
      where: { id },
      data: { [field]: value },
    });

    revalidatePath("/admin/content");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Update fehlgeschlagen." };
  }
}

// ═══════════════════════════════════════════════════════════
// BATCH ACTIONS (Status ändern, Soft-Delete, Restore)
// ═══════════════════════════════════════════════════════════
export async function batchUpdateDrillStatus(ids: string[], status: string) {
  try {
    await checkAdmin();
    await prisma.drill.updateMany({
      where: { id: { in: ids } },
      data: { status: status as any },
    });
    revalidatePath("/admin/content");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Batch-Status fehlgeschlagen." };
  }
}

export async function softDeleteDrills(ids: string[]) {
  try {
    await checkAdmin();
    await prisma.drill.updateMany({
      where: { id: { in: ids } },
      data: { deletedAt: new Date() },
    });
    revalidatePath("/admin/content");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Löschen fehlgeschlagen." };
  }
}

export async function restoreDrills(ids: string[]) {
  try {
    await checkAdmin();
    await prisma.drill.updateMany({
      where: { id: { in: ids } },
      data: { deletedAt: null },
    });
    revalidatePath("/admin/content");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Wiederherstellen fehlgeschlagen." };
  }
}

// In lib/actions/admin.ts hinzufügen

export async function getReviewQueue() {
  try {
    await checkAdmin();
    const drills = await prisma.drill.findMany({
      where: { 
        OR: [
          { status: "PENDING" },
          { status: "IN_REVIEW" },
          { status: "REVISION_REQUESTED" },
          { status: "REJECTED" }
        ]
      },
      include: { author: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    });
    return { success: true, data: drills.map(d => ({ ...d, createdAt: d.createdAt.toISOString() })) };
  } catch (error) {
    return { success: false, error: "Fehler beim Laden der Queue." };
  }
}

export async function updateReviewStatus(drillId: string, newStatus: string, comment?: string) {
  try {
    await checkAdmin();
    
    const drill = await prisma.drill.findUnique({ where: { id: drillId }, include: { author: true } });
    if (!drill) throw new Error("Drill nicht gefunden");

    // Wenn abgelehnt, ist ein Kommentar Pflicht
    if (newStatus === "REJECTED" && !comment) {
      return { success: false, error: "Ein Ablehnungsgrund ist erforderlich." };
    }

    await prisma.drill.update({
      where: { id: drillId },
      data: { 
        status: newStatus as any,
        adminComment: comment || null
      },
    });

    // EMAIL BENACHRICHTIGUNG (Stub für dein späteres Resend/Postmark Setup)
    if (drill.author.email) {
      const subject = newStatus === "APPROVED" ? "Dein Drill wurde freigegeben!" : "Update zu deinem Drill im Coaches Vault";
      const text = newStatus === "APPROVED" 
        ? `Hallo ${drill.author.name}, dein Drill "${drill.title}" wurde freigegeben und ist nun im Vault sichtbar.`
        : `Hallo ${drill.author.name}, dein Drill "${drill.title}" wurde aktualisiert. Status: ${newStatus}. Kommentar: ${comment || "Keiner"}`;
      
      // TODO: await sendEmail(drill.author.email, subject, text);
      console.log(`[Email Mock] An ${drill.author.email}: ${subject}`);
    }

    revalidatePath("/admin/reviews");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function saveAdminNotes(drillId: string, notes: string) {
  try {
    await checkAdmin();
    await prisma.drill.update({
      where: { id: drillId },
      data: { adminNotes: notes },
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: "Notizen konnten nicht gespeichert werden." };
  }
}