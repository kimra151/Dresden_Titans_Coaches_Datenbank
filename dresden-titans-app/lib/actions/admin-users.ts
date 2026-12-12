"use server";

import { revalidatePath } from "next/cache";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

async function checkAdmin() {
  const { userId } = await auth();
  if (!userId) throw new Error("UNAUTHORIZED");
  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user || user.role !== "ADMIN") throw new Error("FORBIDDEN");
}

// ═══════════════════════════════════════════════════════════
// USER ABRUFEN
// ═══════════════════════════════════════════════════════════
export async function getAdminUsers() {
  try {
    await checkAdmin();
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true, name: true, email: true, role: true, team: true, 
        status: true, lastLoginAt: true, createdAt: true,
        _count: { select: { drills: true } }
      }
    });
    return { success: true, data: users.map(u => ({ ...u, createdAt: u.createdAt.toISOString(), lastLoginAt: u.lastLoginAt?.toISOString() || null })) };
  } catch (error) {
    return { success: false, error: "User konnten nicht geladen werden." };
  }
}

// ═══════════════════════════════════════════════════════════
// USER METADATEN AKTUALISIEREN (Rolle, Team)
// ═══════════════════════════════════════════════════════════
export async function updateUserMetadata(userId: string, clerkId: string, field: "role" | "team", value: string) {
  try {
    await checkAdmin();
    
    // 1. In Prisma updaten
    await prisma.user.update({ where: { id: userId }, data: { [field]: value } });
    
    // 2. In Clerk publicMetadata updaten (wichtig für Route-Guards)
    const client = await clerkClient();
    await client.users.updateUserMetadata(clerkId, {
      publicMetadata: { [field]: value }
    });

    revalidatePath("/admin/users");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Update fehlgeschlagen." };
  }
}

// ═══════════════════════════════════════════════════════════
// USER SPERREN / AKTIVIEREN
// ═══════════════════════════════════════════════════════════
export async function toggleUserBanStatus(userId: string, clerkId: string, currentlyBanned: boolean) {
  try {
    await checkAdmin();
    
    const client = await clerkClient();
    
    // 1. In Clerk sperren/entsperren (Das verhindert das Einloggen!)
    if (currentlyBanned) {
      await client.users.unbanUser(clerkId);
    } else {
      await client.users.banUser(clerkId);
    }

    // 2. In Prisma synchronisieren
    await prisma.user.update({ 
      where: { id: userId }, 
      data: { status: currentlyBanned ? "ACTIVE" : "BANNED" } 
    });

    revalidatePath("/admin/users");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Status konnte nicht geändert werden." };
  }
}

// ═══════════════════════════════════════════════════════════
// USER EINLADEN (Magic Link via Clerk)
// ═══════════════════════════════════════════════════════════
export async function inviteUser(email: string, role: string, team: string) {
  try {
    await checkAdmin();
    const client = await clerkClient();

    // Clerk schickt automatisch die Email mit 7-Tage gültigem Magic Link!
    await client.invitations.createInvitation({
      emailAddress: email,
      redirectUrl: process.env.NEXT_PUBLIC_URL + "/login",
      publicMetadata: { role, team },
      notify: true // Sendet die Email automatisch
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.errors?.[0]?.message || "Einladung fehlgeschlagen." };
  }
}