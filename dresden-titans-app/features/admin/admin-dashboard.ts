import "server-only";
import { z } from "zod";
import { requireUser } from "@/features/auth/auth";
import { prisma } from "@/shared/lib/prisma";
import { addDays, today } from "@/features/practice-plans/training-plan";
import { CATEGORY_LABELS } from "@/features/drills/labels";
import type { Category, DrillStatus } from "@prisma/client";

export const DASHBOARD_RANGES = ["7", "30", "90"] as const;

/** Adresszeile von /admin. Unbekannte Werte fallen auf sieben Tage zurück. */
export const dashboardUrlSchema = z.object({ days: z.enum(DASHBOARD_RANGES).catch("7") });

const ACTIVE_DAYS = 30;
const FEED_SIZE = 8;

export type Activity = { id: string; at: Date } & (
  | { type: "drill"; title: string; authorName: string; status: DrillStatus }
  | { type: "coach"; name: string }
);

/**
 * Alle Zahlen des Admin-Dashboards. Die Rolle wird hier geprüft und nicht nur im Layout,
 * weil Next ein Layout beim Wechsel zwischen Seiten nicht neu ausführt.
 */
export async function getAdminDashboard(days: number) {
  try {
    await requireUser("CAN_ADMIN");

    const lastDay = today();
    const firstDay = addDays(lastDay, 1 - days);
    const activeSince = new Date(Date.now() - ACTIVE_DAYS * 24 * 60 * 60 * 1000);
    const inLibrary = { status: "APPROVED", deletedAt: null } as const;

    const [pendingReviews, activeCoaches, totalCoaches, categories, viewsByDay, topDrills, submissions, newCoaches] =
      await Promise.all([
        prisma.drill.count({ where: { status: { in: ["PENDING", "IN_REVIEW"] }, deletedAt: null } }),
        prisma.user.count({ where: { status: "ACTIVE", lastLoginAt: { gte: activeSince } } }),
        prisma.user.count({ where: { status: "ACTIVE" } }),
        prisma.drill.groupBy({ by: ["category"], where: inLibrary, _count: { _all: true } }),

        // Tage nach Dresdner Zeit, auch die ohne Aufruf. Prisma speichert Zeiten als UTC ohne
        // Zeitzone, daher das doppelte AT TIME ZONE.
        prisma.$queryRaw<{ day: string; views: number }[]>`
          SELECT to_char(d, 'YYYY-MM-DD') AS "day", count(v."id")::int AS "views"
          FROM generate_series(${firstDay}::text::timestamp, ${lastDay}::text::timestamp, interval '1 day') AS d
          LEFT JOIN "DrillView" v
            ON v."createdAt" >= d AT TIME ZONE 'Europe/Berlin' AT TIME ZONE 'UTC'
           AND v."createdAt" < (d + interval '1 day') AT TIME ZONE 'Europe/Berlin' AT TIME ZONE 'UTC'
          GROUP BY d
          ORDER BY d
        `,
        prisma.$queryRaw<{ id: string; title: string; views: number }[]>`
          SELECT d."id", d."title", count(*)::int AS "views"
          FROM "DrillView" v
          JOIN "Drill" d ON d."id" = v."drillId"
          WHERE d."status" = 'APPROVED' AND d."deletedAt" IS NULL
            AND v."createdAt" >= ${firstDay}::text::timestamp AT TIME ZONE 'Europe/Berlin' AT TIME ZONE 'UTC'
          GROUP BY d."id"
          ORDER BY "views" DESC, d."title"
          LIMIT 5
        `,

        prisma.drill.findMany({
          where: { deletedAt: null, status: { not: "DRAFT" } }, // Entwürfe sind nicht eingereicht
          take: FEED_SIZE,
          orderBy: { createdAt: "desc" },
          select: { id: true, title: true, status: true, createdAt: true, author: { select: { name: true } } },
        }),
        prisma.user.findMany({
          take: FEED_SIZE,
          orderBy: { createdAt: "desc" },
          select: { id: true, name: true, createdAt: true },
        }),
      ]);

    const drillsIn = new Map(categories.map((row) => [row.category, row._count._all]));

    const activities: Activity[] = [
      ...submissions.map(({ id, title, status, createdAt, author }) => ({
        type: "drill" as const, id, title, status, at: createdAt, authorName: author.name,
      })),
      ...newCoaches.map(({ id, name, createdAt }) => ({ type: "coach" as const, id, name, at: createdAt })),
    ];

    return {
      success: true as const,
      kpis: {
        libraryDrills: categories.reduce((sum, row) => sum + row._count._all, 0),
        pendingReviews,
        activeCoaches,
        totalCoaches,
        viewsToday: viewsByDay.at(-1)?.views ?? 0,
      },
      // Auch leere Kategorien: Sie zeigen, wo der Bibliothek noch Drills fehlen
      categories: (Object.keys(CATEGORY_LABELS) as Category[])
        .map((key) => ({ key, label: CATEGORY_LABELS[key], drills: drillsIn.get(key) ?? 0 }))
        .sort((a, b) => b.drills - a.drills),
      viewsByDay,
      topDrills,
      activities: activities.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, FEED_SIZE),
    };
  } catch (error) {
    console.error("[getAdminDashboard] Fehler:", error);
    return { success: false as const, error: "Das Dashboard konnte nicht geladen werden." };
  }
}
