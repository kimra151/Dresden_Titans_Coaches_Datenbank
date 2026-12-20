import Image from "next/image";
import { Play, Clock } from "lucide-react";
import type { Level } from "@prisma/client"; // type-only → nichts im Bundle
import type { DrillListItem } from "@/features/drills/types";
import { CATEGORY_LABELS, LEVEL_LABELS } from "@/features/drills/labels";

// Gemeinsame Bausteine von DrillCard (Raster) und DrillListCard (Liste)

export interface DrillCardProps {
  drill: DrillListItem;
  index?: number;
  /** Bei einer Suche: diese Begriffe markieren */
  terms?: string[];
}

/**
 * Unter md eine Zeile ohne Rahmen (die Liste steht randlos auf Weiß, siehe LIST_CLASS), ab md eine Karte.
 * Dazu Tastatur-Fokus und Einblenden. Die Richtung (slide-in-from-*) legt die Karte fest.
 */
export const CARD_CLASS =
  "group relative flex gap-3 border-b border-neutral/60 bg-white px-4 py-3 md:gap-0 md:overflow-hidden md:rounded-2xl md:border md:p-0 md:hover:border-primary/40 md:hover:shadow-lg md:hover:shadow-navy/8 has-[a:focus-visible]:ring-[3px] has-[a:focus-visible]:ring-primary max-md:has-[a:focus-visible]:ring-inset transition-[box-shadow,border-color] duration-300 animate-in fade-in fill-mode-backwards motion-reduce:animate-none";

/** Bild links, 120 px breit; ab md füllt es die Karte (die Karte setzt dort Breite oder Höhe selbst) */
export const ROW_IMAGE_CLASS = "relative aspect-[16/10] w-[120px] shrink-0 self-start overflow-hidden rounded-lg bg-ice md:rounded-none";

/** Umschlag der Treffer: unter md randlos über die ganze Breite (AppShell hat dort p-4), Raster oder Liste erst ab md */
export const GRID_CLASS = "-mx-4 flex flex-col bg-white md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:bg-transparent xl:grid-cols-3 2xl:grid-cols-4";
export const LIST_CLASS = "-mx-4 flex flex-col bg-white md:mx-0 md:gap-3 md:bg-transparent";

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
    <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${LEVEL_COLORS[level]}`}>
      {LEVEL_LABELS[level]}
    </span>
  );
}

/** Bild (oder Platzhalter) mit Play-Symbol und Dauer. Füllt den Elternbereich, der `relative` sein muss. */
export function DrillThumbnail({ drill, index, sizes }: { drill: DrillListItem; index: number; sizes: string }) {
  return (
    <>
      {drill.posterImage ? (
        <Image
          src={drill.posterImage}
          alt="" // schmückend: Der Titel steht direkt daneben und würde sonst doppelt vorgelesen
          fill
          unoptimized={drill.posterImage.startsWith("http")}
          className="object-cover"
          sizes={sizes}
          // Statt preload: Auf dem Handy sind nur die ersten Karten sofort sichtbar
          loading={index < 3 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : "auto"}
        />
      ) : (
        <CourtPlaceholder />
      )}

      {/* Play-Overlay bei Hover und Tastatur-Fokus, nur mit Maus: am Handy gibt es keinen Hover */}
      <div className="max-md:hidden absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-has-[a:focus-visible]:opacity-100 transition-opacity duration-300">
        <div className="w-14 h-14 bg-primary/90 rounded-full flex items-center justify-center border border-white/30">
          <Play size={22} className="fill-white text-white ml-1" aria-hidden />
        </div>
      </div>

      {/* Am Handy steht die Dauer im Text neben dem Bild (DrillRowMeta) */}
      <span className="max-md:hidden absolute bottom-3 right-3 px-2.5 py-1 bg-navy/80 rounded-lg text-xs font-bold text-white flex items-center gap-1.5">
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
        className="w-7 h-7 shrink-0 rounded-full overflow-hidden bg-navy flex items-center justify-center text-white text-xs font-bold"
        aria-hidden
      >
        {author.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element -- kleines Bild, kommt fertig von Clerk
          <img src={author.avatar} alt="" loading="lazy" className="w-full h-full object-cover" />
        ) : (
          author.name.charAt(0) || "?"
        )}
      </div>
      <span className="text-xs text-slate font-medium truncate">{author.name}</span>
    </div>
  );
}

/** Ohne Videobild: Spielfeldlinien (halbes Feld) auf Navy */
export function CourtPlaceholder() {
  return (
    <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full bg-navy" aria-hidden>
      <g fill="none" strokeWidth="1.5" className="stroke-cyan/40">
        <rect x="10" y="8" width="140" height="84" />
        <rect x="58" y="8" width="44" height="52" />
        <path d="M58 60a22 22 0 0 0 44 0" />
        <path d="M24 8v22a56 56 0 0 0 112 0V8" />
        <circle cx="80" cy="18" r="3.5" />
      </g>
    </svg>
  );
}

/** Nur unter md: Dauer, Kategorie und Level unter dem Titel. Ab md stehen sie auf Bild und Karte. */
export function DrillRowMeta({ drill }: { drill: DrillListItem }) {
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate md:hidden">
      <span className="tabular-nums">{drill.duration} Min</span>
      <span>{CATEGORY_LABELS[drill.category]}</span>
      <LevelBadge level={drill.level} />
    </p>
  );
}
