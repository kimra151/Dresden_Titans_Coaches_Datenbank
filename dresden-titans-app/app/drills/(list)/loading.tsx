import { Clock } from "lucide-react";
import { PageHeader } from "@/components/drills/PageHeader";
import { DrillGridSkeleton, FilterBarSkeleton } from "@/components/drills/skeletons";

// Liegt in der Gruppe (list), damit /drills/[id] dieses Skeleton nicht erbt.
// Die Adresse ist hier nicht bekannt, deshalb immer Raster, die Standardansicht.
export default function DrillsLoading() {
  return (
    <div className="max-w-[1400px] mx-auto pb-16 sm:px-6">
      <PageHeader icon={Clock} title="Drills & Games Vault" text="Strukturierte Übungen, Small-Sided Games und Trainingsprinzipien für deine Einheiten." />
      <FilterBarSkeleton />
      <DrillGridSkeleton />
    </div>
  );
}
