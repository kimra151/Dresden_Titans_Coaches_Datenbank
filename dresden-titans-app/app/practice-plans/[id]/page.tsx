import { notFound } from "next/navigation";
import { getPracticePlan } from "@/features/practice-plans/actions/practice-plans";
import { PracticePlanBuilder } from "@/features/practice-plans/components/PracticePlanBuilder";

interface PracticePlanDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PracticePlanDetailPage({ params }: PracticePlanDetailPageProps) {
  const { id } = await params;
  const result = await getPracticePlan(id);

  if (!result.success) {
    notFound();
  }

  // key: Nach dem Duplizieren beginnt der Editor mit den Daten der Kopie
  return <PracticePlanBuilder key={result.plan.id} plan={result.plan} />;
}
