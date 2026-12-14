import { getReviewBoard } from "@/lib/actions/admin";
import { ReviewBoard } from "@/components/admin/ReviewBoard";
import { ErrorState } from "@/components/drills/ErrorState";

export const metadata = { title: "Drills prüfen | Coaches Vault" };

export default async function AdminReviewsPage() {
  const result = await getReviewBoard();

  return (
    <div className="mx-auto max-w-[1400px] pb-16">
      <h1 className="mb-1 text-3xl font-bold text-navy">Drills prüfen</h1>
      <p className="mb-6 text-slate">
        Übernimm einen Drill, damit ihn niemand doppelt prüft. Öffne ihn, um zu entscheiden.
      </p>
      {result.success ? <ReviewBoard board={result.board} /> : <ErrorState message={result.error} />}
    </div>
  );
}
