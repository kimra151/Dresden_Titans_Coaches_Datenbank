import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = Number(searchParams.get("limit")) || 50;
  const search = searchParams.get("search");
  const category = searchParams.get("category");
  const level = searchParams.get("level");

  const where: any = {};
  if (category && category !== "ALL") where.category = category;
  if (level && level !== "ALL") where.level = level;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { objective: { contains: search, mode: "insensitive" } },
    ];
  }

  const drills = await prisma.drill.findMany({
    where,
    take: limit,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      category: true,
      level: true,
      duration: true,
      players: true,
      objective: true,
      posterImage: true,
      videoUrl: true,
      execution: true,
      keyPoints: true,
      author: {
        select: { name: true, avatar: true },
      },
    },
  });

  return NextResponse.json({ drills });
}
