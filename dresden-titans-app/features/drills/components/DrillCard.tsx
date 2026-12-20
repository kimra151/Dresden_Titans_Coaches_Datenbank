import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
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

/** Karte der Raster-Ansicht, unter md eine Zeile; die Listen-Ansicht ist DrillListCard */
export function DrillCard({ drill, index = 0, terms }: DrillCardProps) {
  return (
    <article className={`${CARD_CLASS} md:flex-col slide-in-from-bottom-4`} style={cardDelay(index)}>
      <div className={`${ROW_IMAGE_CLASS} md:w-full`}>
        <DrillThumbnail
          drill={drill}
          index={index}
          sizes="(max-width: 767px) 120px, (max-width: 1279px) 50vw, 33vw"
        />
        <span className="max-md:hidden absolute top-3 left-3 px-2.5 py-1 bg-navy/80 rounded-lg text-xs font-bold text-white">
          {CATEGORY_LABELS[drill.category]}
        </span>
      </div>

      <div className="flex flex-col flex-1 min-w-0 md:p-5">
        <div className="hidden md:flex mb-3">
          <LevelBadge level={drill.level} />
        </div>

        <h2 className="font-montserrat font-bold text-base text-navy leading-snug md:mb-3 group-hover:text-primary transition-colors duration-300 line-clamp-2 break-words">
          {/* after: macht die ganze Karte klickbar, vorgelesen wird nur der Titel */}
          <Link href={`/drills/${drill.id}`} className="outline-none after:absolute after:inset-0">
            <Highlight text={drill.title} terms={terms} />
          </Link>
        </h2>

        <DrillRowMeta drill={drill} />

        {/* Nur bei einer Suche, deren Treffer nicht im Titel steht */}
        {drill.snippet && (
          <p className="mt-1 md:mt-0 md:mb-3 text-sm text-slate leading-relaxed line-clamp-1 md:line-clamp-2 break-words">
            <Highlight text={drill.snippet} terms={terms} />
          </p>
        )}

        {/* Footer */}
        <div className="max-md:hidden flex items-center justify-between gap-3 mt-auto pt-3 border-t border-neutral/40">
          <DrillAuthorLine author={drill.author} />
          <ArrowUpRight
            size={16}
            className="shrink-0 text-muted group-hover:text-primary transition-colors duration-300"
            aria-hidden
          />
        </div>
      </div>
    </article>
  );
}
