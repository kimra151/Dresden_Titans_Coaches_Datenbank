import { getDrillById } from "@/features/drills/actions/drills";
import { DrillDetailModal } from "@/features/drills/components/DrillDetailModal";
import { DrillDialog } from "@/features/drills/components/DrillDialog";
import { EmptyState } from "@/features/drills/components/EmptyState";
import { ErrorState } from "@/features/drills/components/ErrorState";

export default async function DrillDetailPage({ params }: PageProps<"/drills/[id]">) {
  const { id } = await params;
  const result = await getDrillById(id);

  if (result.success) {
    const { drill, status, adminComment, isFavorite } = result;
    return <DrillDetailModal drill={drill} status={status} adminComment={adminComment} isFavorite={isFavorite} />;
  }

  // Auch Fehler im Dialog: Über der Liste geöffnet, stünden sie sonst unbemerkt unter den Karten
  const notFound = result.code === "NOT_FOUND" || result.code === "INVALID_INPUT";
  return (
    <DrillDialog label={notFound ? "Drill nicht gefunden" : "Fehler beim Laden"}>
      <div className="m-auto w-full max-w-lg p-6">
        {notFound ? (
          <EmptyState title="Drill nicht gefunden" text="Er wurde gelöscht oder ist nicht freigegeben." />
        ) : (
          <ErrorState message={result.error} />
        )}
      </div>
    </DrillDialog>
  );
}
