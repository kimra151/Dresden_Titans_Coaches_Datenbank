// app/admin/reviews/page.tsx
import { AdminReviewQueue } from "@/components/admin/AdminReviewQueue";

export default function AdminReviewsPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-ice p-4 md:p-8">
      <div className="mx-auto max-w-[1400px]">
        <h1 className="mb-1 text-3xl font-bold text-navy">Review Queue</h1>
        <p className="mb-6 text-muted">Ziehe Cards in Spalten oder klicke für Details.</p>
        <AdminReviewQueue />
      </div>
    </div>
  );
}