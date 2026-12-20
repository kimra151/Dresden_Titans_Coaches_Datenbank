"use server";

import { revalidatePath } from "next/cache";
import { clerkClient } from "@clerk/nextjs/server";
import type { z } from "zod";
import type { Prisma } from "@prisma/client";
import { requireUser } from "@/features/auth/auth";
import { prisma } from "@/shared/lib/prisma";
import { parseTeam } from "@/features/profile/profile";
import { parseRole } from "@/features/auth/roles";
import {
  INVITE_DAYS,
  inviteSchema,
  NO_TEAM,
  userEditSchema,
  userIdSchema,
  USERS_PER_PAGE,
  usersUrlSchema,
} from "@/features/admin/admin-users";

// Rolle, Team und Sperre stehen in Clerk, die DB hält eine Kopie. Deshalb immer Clerk zuerst:
// Scheitert danach die DB, gleicht der Webhook sie an.

type ActionResult = { success: true } | { success: false; error: string };

// ═══════════════════════════════════════════════════════════
// USER
// ═══════════════════════════════════════════════════════════

/** Eine Seite der Tabelle. Nimmt die Adresszeile ungeprüft entgegen. */
export async function getAdminUsers(rawQuery: Record<string, string | string[] | undefined>) {
  try {
    const admin = await requireUser("CAN_ADMIN");
    const { search, role, team, status, ...query } = usersUrlSchema.parse(rawQuery);

    // % und _ sind in LIKE Platzhalter und müssen wörtlich gesucht werden
    const text = { contains: search.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" } as const;
    const where = {
      role,
      team: team === NO_TEAM ? null : team,
      status,
      ...(search ? { OR: [{ name: text }, { email: text }] } : {}),
    } satisfies Prisma.UserWhereInput;

    const total = await prisma.user.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / USERS_PER_PAGE));
    const page = Math.min(query.page, totalPages);

    const users = await prisma.user.findMany({
      where,
      orderBy: [{ name: "asc" }, { id: "asc" }], // die ID hält die Reihenfolge beim Blättern stabil
      skip: (page - 1) * USERS_PER_PAGE,
      take: USERS_PER_PAGE,
      select: {
        id: true, name: true, email: true, role: true, team: true, status: true, lastLoginAt: true,
        _count: { select: { drills: { where: { deletedAt: null } } } },
      },
    });

    return {
      success: true as const,
      users: users.map(({ _count, ...user }) => ({
        ...user,
        role: parseRole(user.role),
        drills: _count.drills,
        isSelf: user.id === admin.id,
      })),
      total,
      page,
      totalPages,
    };
  } catch (error) {
    console.error("[getAdminUsers] Fehler:", error);
    return { success: false as const, error: "Coaches konnten nicht geladen werden." };
  }
}

export async function updateUserAccess(input: z.input<typeof userEditSchema>): Promise<ActionResult> {
  try {
    const admin = await requireUser("CAN_ADMIN");
    const validation = userEditSchema.safeParse(input);
    if (!validation.success) return { success: false, error: validation.error.issues[0].message };
    const { id, role, team } = validation.data;

    // So bleibt immer mindestens ein Admin übrig
    if (id === admin.id && role !== parseRole(admin.role)) {
      return { success: false, error: "Deine eigene Rolle kannst du nicht ändern." };
    }

    const { clerkId } = await prisma.user.findUniqueOrThrow({ where: { id }, select: { clerkId: true } });
    const client = await clerkClient();
    await client.users.updateUserMetadata(clerkId, { publicMetadata: { role, team } });
    await prisma.user.update({ where: { id }, data: { role, team: parseTeam(team) } });

    revalidatePath("/admin/users");
    return { success: true };
  } catch (error) {
    console.error("[updateUserAccess] Fehler:", error);
    return { success: false, error: "Änderung konnte nicht gespeichert werden." };
  }
}

export async function setUserActive(userId: string, active: boolean): Promise<ActionResult> {
  try {
    const admin = await requireUser("CAN_ADMIN");
    const id = userIdSchema.parse(userId);
    if (id === admin.id) return { success: false, error: "Dich selbst kannst du nicht deaktivieren." };

    // Clerk beendet beim Sperren alle Sitzungen und verhindert neue Logins
    const { clerkId } = await prisma.user.findUniqueOrThrow({ where: { id }, select: { clerkId: true } });
    const client = await clerkClient();
    await (active === true ? client.users.unbanUser(clerkId) : client.users.banUser(clerkId));
    await prisma.user.update({ where: { id }, data: { status: active === true ? "ACTIVE" : "BANNED" } });

    revalidatePath("/admin/users");
    return { success: true };
  } catch (error) {
    console.error("[setUserActive] Fehler:", error);
    return { success: false, error: "Status konnte nicht geändert werden." };
  }
}

// ═══════════════════════════════════════════════════════════
// EINLADUNGEN (liegen nur in Clerk)
// ═══════════════════════════════════════════════════════════

/** Verschickte Einladungen, die noch niemand angenommen hat */
export async function getInvitations() {
  try {
    await requireUser("CAN_ADMIN");
    const client = await clerkClient();
    // ponytail: die 100 neuesten, darüber paginieren
    const { data } = await client.invitations.getInvitationList({ status: "pending", limit: 100 });
    return {
      success: true as const,
      invitations: data.map(({ id, emailAddress, publicMetadata, createdAt }) => ({
        id,
        email: emailAddress,
        role: parseRole(publicMetadata?.role),
        team: parseTeam(publicMetadata?.team),
        sentAt: new Date(createdAt),
      })),
    };
  } catch (error) {
    console.error("[getInvitations] Fehler:", error);
    return { success: false as const, error: "Offene Einladungen konnten nicht geladen werden." };
  }
}

// Clerk: Adresse hat schon ein Konto bzw. eine offene Einladung
const ALREADY_KNOWN = ["form_identifier_exists", "duplicate_record"];

export async function inviteUser(input: z.input<typeof inviteSchema>): Promise<ActionResult> {
  try {
    await requireUser("CAN_ADMIN");
    const validation = inviteSchema.safeParse(input);
    if (!validation.success) return { success: false, error: validation.error.issues[0].message };
    const { email, role, team } = validation.data;

    const client = await clerkClient();
    const baseUrl = process.env.NEXT_PUBLIC_URL;
    await client.invitations.createInvitation({
      emailAddress: email,
      // Ohne NEXT_PUBLIC_URL führt der Link auf Clerks eigene Seite
      redirectUrl: baseUrl ? new URL("/sign-up", baseUrl).toString() : undefined,
      publicMetadata: { role, team },
      expiresInDays: INVITE_DAYS,
      notify: true,
    });

    revalidatePath("/admin/users");
    return { success: true };
  } catch (error) {
    console.error("[inviteUser] Fehler:", error);
    const code = (error as { errors?: { code?: string }[] }).errors?.[0]?.code;
    return {
      success: false,
      error: ALREADY_KNOWN.includes(code ?? "")
        ? "Für diese Adresse gibt es schon ein Konto oder eine offene Einladung."
        : "Einladung konnte nicht verschickt werden.",
    };
  }
}

export async function revokeInvitation(invitationId: string): Promise<ActionResult> {
  try {
    await requireUser("CAN_ADMIN");
    const client = await clerkClient();
    await client.invitations.revokeInvitation(userIdSchema.parse(invitationId));
    revalidatePath("/admin/users");
    return { success: true };
  } catch (error) {
    console.error("[revokeInvitation] Fehler:", error);
    return { success: false, error: "Nicht zurückgezogen. Vielleicht wurde die Einladung schon angenommen." };
  }
}
