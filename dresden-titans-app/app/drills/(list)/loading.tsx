import { Clock } from "lucide-react";
import { PageHeader } from "@/features/drills/components/PageHeader";
import { DrillGridSkeleton, FilterBarSkeleton } from "@/features/drills/components/skeletons";

// Liegt in der Gruppe (list), damit /drills/[id] dieses Skeleton nicht erbt.
// Die Adresse ist hier nicht bekannt, deshalb immer Raster, die Standardansicht.
export default function DrillsLoading() {
  return (
    <div className="page-container">
      <PageHeader icon={Clock} title="Drills & Games Vault" text="Strukturierte Übungen, Small-Sided Games und Trainingsprinzipien für deine Einheiten." />
      <FilterBarSkeleton />
      <DrillGridSkeleton />
    </div>
  );
}
