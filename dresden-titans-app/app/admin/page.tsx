import { prisma } from "@/lib/prisma";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import type { Category } from "@prisma/client";

export const dynamic = "force-dynamic";

// ============================================================
// Zeitzonen-Helper (Europe/Berlin) — Server kann in UTC laufen
// ============================================================
const TZ = "Europe/Berlin";

function tzOffsetMs(date: Date, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone, hour12: false,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const parts: Record<string, string> = {};
  for (const p of dtf.formatToParts(date)) parts[p.type] = p.value;
  const asUTC = Date.UTC(
    Number(parts.year), Number(parts.month) - 1, Number(parts.day),
    Number(parts.hour) % 24, Number(parts.minute), Number(parts.second),
  );
  return asUTC - date.getTime();
}

/** Absoluter UTC-Zeitpunkt von "heute, 00:00 Uhr Berlin" */
function startOfTodayInTZ(): Date {
  const now = new Date();
  const offset = tzOffsetMs(now, TZ);
  const shifted = new Date(now.getTime() + offset);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - offset);
}

/** "YYYY-MM-DD"-Schlüssel eines Zeitpunkts, berlin-korrekt */
function dayKeyInTZ(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date); // en-CA formatiert als YYYY-MM-DD
}

// FIX #3: Fallback-Labels, falls CategoryConfig (noch) nicht geseedet ist.
// Bei geseedetem CategoryConfig gewinnen dessen Labels.
const DEFAULT_CATEGORY_LABELS: Record<Category, string> = {
  SHOOTING: "Shooting",
  FINISHING: "Finishing",
  BALLHANDLING: "Ballhandling",
  DEFENSE: "Defense",
  ATHLETICS: "Athletik",
  TEAM_OFFENSE: "Team Offense",
  TEAM_DEFENSE: "Team Defense",
};

export default async function AdminPage() {
  // Guard ist jetzt im app/admin/layout.tsx (FIX #6)

  const todayStart = startOfTodayInTZ();
  const weekStart = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000); // exakt 7 Kalendertage inkl. heute
  const activeSince = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // FIX #5: "aktiv" = Login in den letzten 30 Tagen

  const [
    totalDrills,
    pendingReviews,
    activeCoaches,
    viewsToday,
    recentSubmissions,
    categoryStats,
    viewsHistory,
    categoryConfigs,
  ] = await Promise.all([
    // FIX #1: überall deletedAt: null → Papierkorb-Drills fliegen aus allen Zahlen raus
    prisma.drill.count({ where: { deletedAt: null } }),
    prisma.drill.count({ where: { status: "PENDING", deletedAt: null } }),
    // FIX #5: wirklich AKTIVE Coaches statt Total-Count (BANNED raus, 30-Tage-Fenster)
    prisma.user.count({
      where: { status: "ACTIVE", lastLoginAt: { gte: activeSince } },
    }),
    // drill: { deletedAt: null } setzt die DrillView-Relation aus dem Schema-Fix unten voraus
    prisma.drillView.count({
      where: { createdAt: { gte: todayStart }, drillId: { not: undefined } },
    }),
    prisma.drill.findMany({
      where: { deletedAt: null },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true, title: true, status: true, createdAt: true,
        author: { select: { name: true } },
      },
    }),
    prisma.drill.groupBy({
      by: ["category"],
      where: { deletedAt: null },
      _count: { _all: true },
    }),
    prisma.drillView.findMany({
      where: { createdAt: { gte: weekStart }, drillId: { not: undefined } },
      select: { createdAt: true },
    }),
    // FIX #3: Anzeige-Labels aus CategoryConfig holen
    prisma.categoryConfig.findMany({ select: { key: true, label: true } }),
  ]);

  // Views nach BERLINER Kalendertag gruppieren (nicht UTC!)
  const countsByDay = new Map<string, number>();
  for (const view of viewsHistory) {
    const key = dayKeyInTZ(view.createdAt);
    countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
  }

  // Vollständige + sortierte 7-Tage-Liste, inkl. Tage mit 0 Views
  const weekdayFormatter = new Intl.DateTimeFormat("de-DE", { timeZone: TZ, weekday: "short" });
  const viewsLast7Days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(weekStart.getTime() + i * 24 * 60 * 60 * 1000);
    return {
      date: i === 6 ? "Heute" : weekdayFormatter.format(day),
      views: countsByDay.get(dayKeyInTZ(day)) ?? 0,
    };
  });

  // Datumsformatierung SERVERSEITIG → kein Hydration-Risiko
  const dateFormatter = new Intl.DateTimeFormat("de-DE", {
    timeZone: TZ, day: "2-digit", month: "short", year: "numeric",
  });

  const categoryLabels = new Map(categoryConfigs.map((c) => [c.key, c.label]));

  return (
    <div className="min-h-screen bg-ice p-4 md:p-8">
      <AdminDashboardClient
        kpis={{ totalDrills, pendingReviews, activeUsers: activeCoaches, viewsToday }}
        recentSubmissions={recentSubmissions.map((s) => ({
          id: s.id,
          title: s.title,
          authorName: s.author.name?.trim() || "Unbekannt",
          status: s.status,
          createdAtFormatted: dateFormatter.format(s.createdAt),
        }))}
        categoryStats={categoryStats
          .map((c) => ({
            name: categoryLabels.get(c.category) ?? DEFAULT_CATEGORY_LABELS[c.category],
            value: c._count._all,
          }))
          .sort((a, b) => b.value - a.value) // größte Segmente zuerst (Legende lesbarer)
        }
        viewsHistory={viewsLast7Days}
      />
    </div>
  );
}