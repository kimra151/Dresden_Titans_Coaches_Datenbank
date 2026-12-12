import { notFound } from "next/navigation";
import { getPracticePlan } from "@/lib/actions/practice-plans";
import { PracticePlanBuilder } from "@/components/practice-plans/PracticePlanBuilder";

interface PracticePlanDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PracticePlanDetailPage({ params }: PracticePlanDetailPageProps) {
  const { id } = await params;
  const result = await getPracticePlan(id);

  if (!result.success || !result.plan) {
    notFound();
  }

  const plan = result.plan;

  return (
    <PracticePlanBuilder
      planId={plan.id}
      initialData={{
        title: plan.title,
        team: plan.team,
        date: plan.date,
        playerCount: plan.playerCount,
        courtCount: plan.courtCount,
        duration: plan.duration,
        theme: plan.theme,
        items: plan.items.map((item) => ({
          id: item.id,
          drillId: item.drillId,
          customTitle: item.customTitle || undefined,
          customSetup: item.customSetup || undefined,
          customCues: item.customCues || undefined,
          duration: Number(item.duration),
          order: item.order,
          drill: item.drill ? {
            id: item.drill.id,
            title: item.drill.title,
            category: item.drill.category,
            level: item.drill.level,
            duration: String(item.drill.duration), // <--- In String umwandeln
            players: item.drill.players,
            objective: item.drill.objective || undefined,
            posterImage: item.drill.posterImage ?? null,
            videoUrl: item.drill.videoUrl,
            execution: item.drill.execution,
            keyPoints: item.drill.keyPoints,
            author: item.drill.author,
            createdAt: item.drill.createdAt.toISOString(), // <--- DAS HINZUFÜGEN!
          } : null,
        })),
      }}
    />
  );
}
