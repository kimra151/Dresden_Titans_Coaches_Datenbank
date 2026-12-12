import { Suspense } from "react";
import { getDrills } from "@/lib/actions/drills";
import { FilterBar } from "@/components/drills/FilterBar";
import { DrillGrid } from "@/components/drills/DrillGrid";
import { DrillGridSkeleton } from "@/components/drills/skeletons";
import { PageHeader } from "@/components/drills/PageHeader";
import type { Category, Level } from "@prisma/client";

interface DrillsPageProps {
  searchParams?: Promise<{
    page?: string;
    category?: string;
    level?: string;
    search?: string;
    subcategory?: string; // NEU: Subcategory String aus der URL
  }>;
}

export default async function DrillsPage({ searchParams }: DrillsPageProps) {
  // Next.js 15: searchParams ist ein Promise!
  const params = await searchParams;

  const page = Number(params?.page) || 1;
  const category = params?.category as Category | undefined;
  const level = params?.level as Level | undefined;
  const search = params?.search;
  
  // NEU: Subcategory String in ein Array umwandeln
  const subcategoryParam = params?.subcategory;
  const subcategories = subcategoryParam ? subcategoryParam.split(",") : [];

  // Daten-Promise erstellen (wird von Suspense konsumiert)
  const drillsPromise = getDrills({
    page,
    limit: 12,
    category,
    level,
    search,
    subcategories: subcategories.length > 0 ? subcategories : undefined, // NEU
  });

  return (
    <div className="max-w-[1400px] mx-auto pb-16 px-4 sm:px-6">
      <PageHeader />

      {/* Interaktive Filter-Bar */}
      <FilterBar
        activeCategory={category}
        activeLevel={level}
        searchQuery={search}
        activeSubcategories={subcategories} // NEU: Array übergeben
      />

      {/* Server-rendered Grid mit Streaming-Skeleton */}
      <Suspense 
        fallback={<DrillGridSkeleton />} 
        key={`${page}-${category}-${level}-${search}-${subcategoryParam}`}
      >
        <DrillGrid data={drillsPromise} />
      </Suspense>
    </div>
  );
}