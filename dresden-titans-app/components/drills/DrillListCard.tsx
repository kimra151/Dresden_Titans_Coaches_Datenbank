import Link from "next/link";
import { CATEGORY_LABELS } from "@/lib/utils/labels";
import { CARD_CLASS, cardDelay, DrillAuthorLine, DrillThumbnail, LevelBadge, type DrillCardProps } from "./DrillCardParts";
import { Highlight } from "./Highlight";

/** Zeile der Listen-Ansicht: Bild links, Text rechts */
export function DrillListCard({ drill, index = 0, terms }: DrillCardProps) {
  return (
    <article className={`${CARD_CLASS} slide-in-from-left-4`} style={cardDelay(index)}>
      <div className="relative overflow-hidden bg-ice w-28 sm:w-52 shrink-0">
        <DrillThumbnail drill={drill} index={index} sizes="(max-width: 639px) 112px, 208px" />
      </div>

      <div className="flex-1 min-w-0 p-4">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex flex-wrap gap-1.5">
            <span className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-navy bg-navy text-white">
              {CATEGORY_LABELS[drill.category]}
            </span>
            <LevelBadge level={drill.level} />
          </div>
          {/* Auf dem Handy ist dafür kein Platz */}
          <div className="hidden sm:block min-w-0">
            <DrillAuthorLine author={drill.author} />
          </div>
        </div>

        <h2 className="font-montserrat font-bold text-[16px] text-navy leading-snug group-hover:text-primary transition-colors duration-300 line-clamp-2 break-words">
          {/* after: macht die ganze Zeile klickbar, vorgelesen wird nur der Titel */}
          <Link href={`/drills/${drill.id}`} className="outline-none after:absolute after:inset-0">
            <Highlight text={drill.title} terms={terms} />
          </Link>
        </h2>

        {/* objective ist Pflicht und das, was im Upload "Beschreibung" heißt; description ist meist leer */}
        {(drill.snippet ?? drill.objective) && (
          <p className="mt-1 max-w-3xl text-[13px] text-slate leading-relaxed line-clamp-2 break-words">
            <Highlight text={drill.snippet ?? drill.objective} terms={terms} />
          </p>
        )}
      </div>
    </article>
  );
}
