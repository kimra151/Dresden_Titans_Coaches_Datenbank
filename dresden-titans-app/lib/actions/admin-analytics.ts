"use server";

import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

async function checkAdmin() {
  const { userId } = await auth();
  if (!userId) throw new Error("UNAUTHORIZED");
  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user || user.role !== "ADMIN") throw new Error("FORBIDDEN");
}

function getStartDate(timeframe: string): Date {
  const now = new Date();
  switch (timeframe) {
    case "today": return new Date(now.setHours(0, 0, 0, 0));
    case "week": const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7); return weekAgo;
    case "month": const monthAgo = new Date(); monthAgo.setMonth(monthAgo.getMonth() - 1); return monthAgo;
    case "season": const seasonAgo = new Date(); seasonAgo.setMonth(seasonAgo.getMonth() - 12); return seasonAgo; // Vereinfacht: 1 Jahr
    default: return new Date(0); // Alle Zeit
  }
}

export async function getAnalyticsData(timeframe: string = "month") {
  try {
    await checkAdmin();
    const startDate = getStartDate(timeframe);

    const [topDrills, authorRanking, categoryStats, activeUsers, totalUsers] = await Promise.all([
      // Top 10 Drills (nach Views in dem Zeitraum - wir nehmen hier der Einfachheit halber Gesamt-Views)
      prisma.drill.findMany({
        take: 10,
        orderBy: { views: "desc" },
        select: { id: true, title: true, views: true, category: true }
      }),
      
      // Author Ranking
      prisma.user.findMany({
        where: { drills: { some: {} } },
        select: { 
          name: true, 
          _count: { select: { drills: true } },
          drills: { select: { views: true } }
        }
      }),

      // Kategorie Verteilung
      prisma.drill.groupBy({
        by: ["category"],
        _count: { _all: true },
      }),

      // Aktive User (mindestens 1 View in Zeitraum)
      prisma.drillView.groupBy({
        by: ["userId"],
        where: { createdAt: { gte: startDate } },
      }),

      // Total Users
      prisma.user.count()
    ]);

    // Author Ranking aufbereiten (Views summieren)
    const formattedAuthors = authorRanking.map(a => ({
      name: a.name,
      drillCount: a._count.drills,
      totalViews: a.drills.reduce((sum, d) => sum + d.views, 0)
    })).sort((a, b) => b.totalViews - a.totalViews);

    return {
      success: true,
      data: {
        topDrills,
        authors: formattedAuthors,
        categories: categoryStats.map(c => ({ name: c.category, value: c._count._all })),
        engagement: {
          active: activeUsers.length,
          inactive: totalUsers - activeUsers.length,
          total: totalUsers
        }
      }
    };
  } catch (error) {
    return { success: false, error: "Analytics konnten nicht geladen werden." };
  }
}