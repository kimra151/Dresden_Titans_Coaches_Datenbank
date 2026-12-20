import type { Category, Level } from "@prisma/client";
import { CourtPlaceholder, LevelBadge } from "@/features/drills/components/DrillCardParts";
import { CATEGORY_LABELS } from "@/features/drills/labels";

interface DrillRowBodyProps {
  drill: { title: string; category: Category; duration: number; posterImage: string | null; level?: Level };
}

/** Bild links, Titel (höchstens zwei Zeilen), Minuten, Kategorie und Level: die Zeile aus der Drill-Liste für Playlist und Drill-Auswahl */
export function DrillRowBody({ drill }: DrillRowBodyProps) {
  return (
    <>
      <span className="relative block aspect-[16/10] w-24 shrink-0 self-start overflow-hidden rounded-lg bg-ice sm:w-[120px]">
        {drill.posterImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- Domain des Buckets steht noch nicht fest
          <img src={drill.posterImage} alt="" loading="lazy" draggable={false} className="size-full object-cover" />
        ) : (
          <CourtPlaceholder />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 break-words font-montserrat text-base font-bold leading-snug text-navy">{drill.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate">
          <span className="tabular-nums">{drill.duration} Min</span>
          <span>{CATEGORY_LABELS[drill.category]}</span>
          {drill.level && <LevelBadge level={drill.level} />}
        </span>
      </span>
    </>
  );
}
