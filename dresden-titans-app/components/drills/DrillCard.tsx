import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/utils/labels";
import { CARD_CLASS, cardDelay, DrillAuthorLine, DrillThumbnail, LevelBadge, type DrillCardProps } from "./DrillCardParts";
import { Highlight } from "./Highlight";

/** Karte der Raster-Ansicht; die Listen-Ansicht ist DrillListCard */
export function DrillCard({ drill, index = 0, terms }: DrillCardProps) {
  return (
    <article className={`${CARD_CLASS} flex-col slide-in-from-bottom-4`} style={cardDelay(index)}>
      <div className="relative overflow-hidden bg-ice aspect-[16/10] w-full">
        <DrillThumbnail
          drill={drill}
          index={index}
          sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 33vw"
        />
        <span className="absolute top-3 left-3 px-2.5 py-1 bg-navy/80 rounded-lg text-[11px] font-bold text-white">
          {CATEGORY_LABELS[drill.category]}
        </span>
      </div>

      <div className="flex flex-col flex-1 min-w-0 p-5">
        <div className="flex mb-3">
          <LevelBadge level={drill.level} />
        </div>

        <h2 className="font-montserrat font-bold text-[16px] text-navy leading-snug mb-3 group-hover:text-primary transition-colors duration-300 line-clamp-2 break-words">
          {/* after: macht die ganze Karte klickbar, vorgelesen wird nur der Titel */}
          <Link href={`/drills/${drill.id}`} className="outline-none after:absolute after:inset-0">
            <Highlight text={drill.title} terms={terms} />
          </Link>
        </h2>

        {/* Nur bei einer Suche, deren Treffer nicht im Titel steht */}
        {drill.snippet && (
          <p className="mb-3 text-[13px] text-slate leading-relaxed line-clamp-2 break-words">
            <Highlight text={drill.snippet} terms={terms} />
          </p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 mt-auto pt-3 border-t border-neutral/40">
          <DrillAuthorLine author={drill.author} />
          <ArrowUpRight
            size={16}
            className="shrink-0 text-muted group-hover:text-primary motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5 transition-[translate,color] duration-300"
            aria-hidden
          />
        </div>
      </div>
    </article>
  );
}
