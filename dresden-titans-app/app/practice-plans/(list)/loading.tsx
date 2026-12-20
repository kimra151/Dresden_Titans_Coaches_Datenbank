import { CalendarDays } from "lucide-react";
import { PageHeader } from "@/features/drills/components/PageHeader";
import { PlanListSkeleton } from "@/features/practice-plans/components/PlanListSkeleton";

// Liegt in der Gruppe (list), damit /practice-plans/[id] und /new es nicht erben.
// Die Adresse ist hier nicht bekannt, deshalb immer die Woche, die Standardansicht.
export default function PracticePlansLoading() {
  return (
    <div className="page-container">
      <PageHeader icon={CalendarDays} title="Trainingspläne" text="Plane deine Trainingseinheiten mit Drills, Zeitachse und PDF-Export." />
      <div className="mb-4 h-11 w-60 animate-pulse rounded-xl bg-navy/15" aria-hidden />
      <PlanListSkeleton />
    </div>
  );
}
