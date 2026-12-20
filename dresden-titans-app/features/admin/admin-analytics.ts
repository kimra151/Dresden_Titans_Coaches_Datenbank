import "server-only";
import { Prisma } from "@prisma/client";
import { requireUser } from "@/features/auth/auth";
import { prisma } from "@/shared/lib/prisma";
import { addDays, today } from "@/features/practice-plans/training-plan";
import type { DrillStats } from "@/features/admin/analytics";

/** Alle Zahlen der Auswertung. Die Rolle wird hier geprüft, auch Route Handler und Seiten laufen darüber. */
export async function getAnalytics(days: number) {
  try {
    await requireUser("CAN_ADMIN");

    const lastDay = today();
    const firstDay = addDays(lastDay, 1 - days);
    // Beginn des ersten Tages in Dresdner Zeit, als UTC (wie im Dashboard)
    const start = Prisma.sql`${firstDay}::text::timestamp AT TIME ZONE 'Europe/Berlin' AT TIME ZONE 'UTC'`;

    const [drills, activeCoaches, totalCoaches] = await Promise.all([
      prisma.$queryRaw<DrillStats[]>`
        SELECT d."id", d."title", d."category", d."level", d."authorId", u."name" AS "authorName", d."createdAt",
               d."createdAt" >= ${start} AS "isNew",
               count(v."id")::int AS "views",
               (count(v."id") FILTER (WHERE v."userId" IS DISTINCT FROM d."authorId"))::int AS "viewsByOthers"
        FROM "Drill" d
        JOIN "User" u ON u."id" = d."authorId"
        LEFT JOIN "DrillView" v ON v."drillId" = d."id" AND v."createdAt" >= ${start}
        WHERE d."status" = 'APPROVED' AND d."deletedAt" IS NULL
        GROUP BY d."id", u."id"
      `,
      prisma.$queryRaw<{ count: number }[]>`
        SELECT count(DISTINCT u."id")::int AS "count"
        FROM "DrillView" v
        JOIN "User" u ON u."id" = v."userId"
        JOIN "Drill" d ON d."id" = v."drillId"
        WHERE u."status" = 'ACTIVE' AND v."createdAt" >= ${start}
          AND d."status" = 'APPROVED' AND d."deletedAt" IS NULL
      `.then(([row]) => row?.count ?? 0),
      prisma.user.count({ where: { status: "ACTIVE" } }),
    ]);

    return { success: true as const, firstDay, lastDay, drills, activeCoaches, totalCoaches };
  } catch (error) {
    console.error("[getAnalytics] Fehler:", error);
    const denied = error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN");
    return {
      success: false as const,
      denied,
      error: denied ? "Dafür fehlt dir die Berechtigung." : "Die Auswertung konnte nicht geladen werden.",
    };
  }
}
