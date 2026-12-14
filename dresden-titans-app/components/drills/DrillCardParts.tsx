import Image from "next/image";
import { Film, Play, Clock } from "lucide-react";
import type { Level } from "@prisma/client"; // type-only → nichts im Bundle
import type { DrillListItem } from "@/lib/types/drill";
import { LEVEL_LABELS } from "@/lib/utils/labels";

// Gemeinsame Bausteine von DrillCard (Raster) und DrillListCard (Liste)

export interface DrillCardProps {
  drill: DrillListItem;
  index?: number;
  /** Bei einer Suche: diese Begriffe markieren */
  terms?: string[];
}

/** Rahmen, Hover, Tastatur-Fokus und Einblenden. Die Richtung (slide-in-from-*) legt die Karte fest. */
export const CARD_CLASS =
  "group relative flex bg-white rounded-2xl overflow-hidden border border-neutral/60 hover:border-primary/40 hover:shadow-lg hover:shadow-navy/8 motion-safe:hover:-translate-y-1 has-[a:focus-visible]:ring-[3px] has-[a:focus-visible]:ring-primary transition-[translate,box-shadow,border-color] duration-300 animate-in fade-in fill-mode-backwards motion-reduce:animate-none";

/** Karten erscheinen nacheinander */
export const cardDelay = (index: number) => ({ animationDelay: `${index * 40}ms` });

const CYAN = "bg-cyan-100 text-cyan-800 border-cyan-300";
const ORANGE = "bg-orange-100 text-orange-800 border-orange-300";
const RED = "bg-red-100 text-red-800 border-red-300";

// Cyan = Nachwuchs, Orange = Jugend-Bundesliga, Rot = Profis
const LEVEL_COLORS: Record<Level, string> = {
  U10_U12: CYAN,
  U13_U14: CYAN,
  JBBL: ORANGE,
  NBBL: ORANGE,
  PRO: RED,
  ALL: "bg-slate-100 text-slate border-slate-300",
};

export function LevelBadge({ level }: { level: Level }) {
  return (
    <span className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border ${LEVEL_COLORS[level]}`}>
      {LEVEL_LABELS[level]}
    </span>
  );
}

/** Bild mit Play-Symbol und Dauer. Füllt den Elternbereich, der `relative` sein muss. */
export function DrillThumbnail({ drill, index, sizes }: { drill: DrillListItem; index: number; sizes: string }) {
  return (
    <>
      {drill.posterImage ? (
        <Image
          src={drill.posterImage}
          alt="" // schmückend: Der Titel steht direkt daneben und würde sonst doppelt vorgelesen
          fill
          unoptimized={drill.posterImage.startsWith("http")}
          className="object-cover motion-safe:group-hover:scale-105 transition-transform duration-700 ease-out"
          sizes={sizes}
          // Statt preload: Auf dem Handy sind nur die ersten Karten sofort sichtbar
          loading={index < 3 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : "auto"}
        />
      ) : (
        <Film size={28} className="absolute inset-0 m-auto text-primary/40" aria-hidden />
      )}

      {/* Play-Overlay bei Hover und Tastatur-Fokus */}
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-has-[a:focus-visible]:opacity-100 transition-opacity duration-300">
        <div className="w-14 h-14 bg-primary/90 rounded-full flex items-center justify-center border border-white/30 shadow-2xl motion-safe:scale-75 group-hover:scale-100 group-has-[a:focus-visible]:scale-100 transition-transform duration-300 ease-out">
          <Play size={22} className="fill-white text-white ml-1" aria-hidden />
        </div>
      </div>

      <span className="absolute bottom-3 right-3 px-2.5 py-1 bg-navy/80 rounded-lg text-[11px] font-bold text-white flex items-center gap-1.5">
        <Clock size={11} aria-hidden />
        {drill.duration} Min
      </span>
    </>
  );
}

export function DrillAuthorLine({ author }: { author: DrillListItem["author"] }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        className="w-7 h-7 shrink-0 rounded-full overflow-hidden bg-gradient-to-br from-navy to-primary flex items-center justify-center text-white text-[11px] font-bold"
        aria-hidden
      >
        {author.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element -- kleines Bild, kommt fertig von Clerk
          <img src={author.avatar} alt="" loading="lazy" className="w-full h-full object-cover" />
        ) : (
          author.name.charAt(0) || "?"
        )}
      </div>
      <span className="text-[12px] text-slate font-medium truncate">{author.name}</span>
    </div>
  );
}
