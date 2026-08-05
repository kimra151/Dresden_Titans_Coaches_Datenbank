import { notFound } from "next/navigation";
import { getDrillById } from "@/lib/actions/drills";
import { DrillDetailModal } from "@/components/drills/DrillDetailModal";

interface DrillDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function DrillDetailPage({ params }: DrillDetailPageProps) {
  const { id } = await params;
  const result = await getDrillById(id);

  if (!result.success || !result.drill) {
    notFound();
  }

  return (
    <div>
      {/* Overlay-Hintergrund für Modal-Feeling */}
      <div className="fixed inset-0 bg-[#0B1F3A]/80 z-40" />

      {/* Modal mit Server-seitig gefetchten Daten */}
      <DrillDetailModal drill={result.drill} />
    </div>
  );
}
