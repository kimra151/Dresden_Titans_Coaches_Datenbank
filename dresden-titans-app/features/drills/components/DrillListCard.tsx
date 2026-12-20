import Link from "next/link";
import { CATEGORY_LABELS } from "@/features/drills/labels";
import {
  CARD_CLASS,
  cardDelay,
  DrillAuthorLine,
  DrillRowMeta,
  DrillThumbnail,
  LevelBadge,
  ROW_IMAGE_CLASS,
  type DrillCardProps,
} from "./DrillCardParts";
import { Highlight } from "./Highlight";

/** Zeile der Listen-Ansicht: Bild links, Text rechts. Unter md ist jede Ansicht so (siehe DrillCard). */
export function DrillListCard({ drill, index = 0, terms }: DrillCardProps) {
  return (
    <article className={`${CARD_CLASS} slide-in-from-left-4`} style={cardDelay(index)}>
      <div className={`${ROW_IMAGE_CLASS} md:aspect-auto md:w-52 md:self-auto`}>
        <DrillThumbnail drill={drill} index={index} sizes="(max-width: 767px) 120px, 208px" />
      </div>

      <div className="flex-1 min-w-0 md:p-4">
        <div className="hidden md:flex items-center justify-between gap-3 mb-2">
          <div className="flex flex-wrap gap-1.5">
            <span className="px-2.5 py-1 text-xs font-bold rounded-lg border border-navy bg-navy text-white">
              {CATEGORY_LABELS[drill.category]}
            </span>
            <LevelBadge level={drill.level} />
          </div>
          <div className="min-w-0">
            <DrillAuthorLine author={drill.author} />
          </div>
        </div>

        <h2 className="font-montserrat font-bold text-base text-navy leading-snug group-hover:text-primary transition-colors duration-300 line-clamp-2 break-words">
          {/* after: macht die ganze Zeile klickbar, vorgelesen wird nur der Titel */}
          <Link href={`/drills/${drill.id}`} className="outline-none after:absolute after:inset-0">
            <Highlight text={drill.title} terms={terms} />
          </Link>
        </h2>

        <DrillRowMeta drill={drill} />

        {/* objective ist Pflicht und das, was im Upload "Beschreibung" heißt; description ist meist leer */}
        {(drill.snippet ?? drill.objective) && (
          <p className="mt-1 max-w-3xl text-sm text-slate leading-relaxed line-clamp-1 md:line-clamp-2 break-words">
            <Highlight text={drill.snippet ?? drill.objective} terms={terms} />
          </p>
        )}
      </div>
    </article>
  );
}
