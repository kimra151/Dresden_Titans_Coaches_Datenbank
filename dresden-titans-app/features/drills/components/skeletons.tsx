import type { ReactNode } from "react";
import { ALL_CATEGORIES } from "@/features/drills/labels";
import { GRID_CLASS, LIST_CLASS } from "./DrillCardParts";

// Platzhalter mit den Maßen der echten Komponenten, damit beim Austausch nichts springt.
// Wer dort Abstände oder Höhen ändert, zieht sie hier nach.

// Wie CARD_CLASS: unter md eine Zeile, ab md eine Karte
const CARD = "flex gap-3 border-b border-neutral/60 bg-white px-4 py-3 md:gap-0 md:overflow-hidden md:rounded-2xl md:border md:p-0";
const ROW_IMAGE = "aspect-[16/10] w-[120px] shrink-0 rounded-lg md:rounded-none";
const COUNT = 6;

/** Durchscheinendes Navy: hebt sich auf weißen Karten und auf dem hellblauen Seitenhintergrund ab */
function Bone({ className }: { className: string }) {
  return <div className={`bg-navy/15 animate-pulse ${className}`} />;
}

/** Trefferzeile über den Karten und der Text für Screenreader */
function ResultsSkeleton({ className, children }: { className: string; children: ReactNode }) {
  return (
    <>
      <p className="sr-only">Drills werden geladen…</p>
      <div aria-hidden>
        <Bone className="h-5 w-32 mb-3 md:mb-6 mx-1 rounded" />
        <div className={className}>{children}</div>
      </div>
    </>
  );
}

function AuthorSkeleton() {
  return (
    <div className="flex items-center gap-2.5">
      <Bone className="w-7 h-7 shrink-0 rounded-full" />
      <Bone className="h-3 w-20 rounded" />
    </div>
  );
}

/** Eine Karte der Raster-Ansicht, siehe DrillCard */
export function DrillCardSkeleton() {
  return (
    <div className={`${CARD} md:flex-col`}>
      <Bone className={`${ROW_IMAGE} md:w-full`} />
      <div className="min-w-0 flex-1 md:p-5">
        <Bone className="hidden md:block h-[26px] w-20 mb-3 rounded-lg" />
        {/* Titel, zwei Zeilen */}
        <div className="h-11 md:mb-3 flex flex-col justify-around">
          <Bone className="h-4 w-full rounded" />
          <Bone className="h-4 w-2/3 rounded" />
        </div>
        <Bone className="mt-1 h-[26px] w-2/3 rounded md:hidden" />
        <div className="hidden md:block pt-3 border-t border-neutral/40">
          <AuthorSkeleton />
        </div>
      </div>
    </div>
  );
}

/** Raster-Ansicht, siehe DrillGrid */
export function DrillGridSkeleton() {
  return (
    <ResultsSkeleton className={GRID_CLASS}>
      {Array.from({ length: COUNT }, (_, i) => (
        <DrillCardSkeleton key={i} />
      ))}
    </ResultsSkeleton>
  );
}

/** Listen-Ansicht, siehe DrillListCard */
export function DrillListSkeleton() {
  return (
    <ResultsSkeleton className={LIST_CLASS}>
      {Array.from({ length: COUNT }, (_, i) => (
        <div key={i} className={CARD}>
          <Bone className={`${ROW_IMAGE} md:aspect-auto md:w-52`} />
          <div className="flex-1 min-w-0 md:p-4">
            <div className="hidden md:flex items-center justify-between gap-3 mb-2">
              <Bone className="h-[26px] w-36 max-w-full rounded-lg" />
              <AuthorSkeleton />
            </div>
            {/* Am Handy brechen die meisten Titel um */}
            <Bone className="h-11 md:h-[22px] w-2/3 rounded" />
            <Bone className="mt-1 h-[26px] w-1/2 rounded md:hidden" />
            {/* Beschreibung, zwei Zeilen; am Handy eine */}
            <div className="mt-1 hidden h-[42px] max-w-3xl flex-col justify-around md:flex">
              <Bone className="h-3 w-full rounded" />
              <Bone className="h-3 w-4/5 rounded" />
            </div>
          </div>
        </div>
      ))}
    </ResultsSkeleton>
  );
}

/** Leiste ohne aktive Filter, siehe FilterBar */
export function FilterBarSkeleton() {
  return (
    <div
      aria-hidden
      className="mb-4 flex flex-col gap-4 md:mb-10 md:rounded-2xl md:border md:border-neutral/60 md:bg-white md:p-4 md:shadow-lg md:shadow-navy/5"
    >
      <div className="flex items-center gap-3">
        <Bone className="h-[50px] md:h-[46px] flex-1 rounded-xl" />
        <Bone className="md:hidden h-[46px] w-[84px] rounded-xl" />
        <Bone className="hidden md:block h-[46px] w-[50px] lg:w-[123px] rounded-xl" />
        <Bone className="hidden md:block h-[46px] w-[150px] rounded-xl" />
        <Bone className="hidden md:block h-[46px] w-[148px] rounded-xl" />
        <Bone className="hidden md:block h-[46px] w-[86px] rounded-xl" />
      </div>
      <div className="hidden md:flex flex-wrap gap-2">
        {ALL_CATEGORIES.map(({ value, label }) => (
          // Unsichtbarer Text statt fester Breite: Die Knöpfe brechen so um wie die echten
          <span
            key={value}
            className="h-[38px] pl-4 pr-[50px] rounded-xl text-xs font-bold text-transparent bg-navy/15 animate-pulse"
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Geöffneter Drill, siehe DrillDialog und DrillDetailModal. Blendet ein, der Dialog danach nicht mehr. */
export function DrillDetailSkeleton() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 animate-in fade-in duration-200 motion-reduce:animate-none">
      <p role="status" className="sr-only">
        Drill wird geladen…
      </p>
      <div
        aria-hidden
        className="flex h-dvh w-full flex-col overflow-hidden bg-white md:h-[90dvh] md:w-[calc(100%-3rem)] md:max-w-6xl md:rounded-3xl md:bg-slate-50 md:shadow-lg"
      >
        {/* Kopfzeile: Schließen, Kategorie, Level, Herz und Teilen (siehe DrillDialog) */}
        <div className="flex h-[calc(60px+env(safe-area-inset-top))] shrink-0 items-center gap-2 border-b border-neutral/60 bg-white px-2 pt-[env(safe-area-inset-top)] md:h-[60px] md:pt-0 lg:px-6">
          <Bone className="size-11 shrink-0 rounded-full lg:order-last" />
          <Bone className="h-[26px] w-24 rounded-lg" />
          <Bone className="h-[26px] w-20 rounded-lg" />
          <Bone className="ml-auto size-11 rounded-xl" />
          <Bone className="size-11 rounded-xl" />
        </div>
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="flex flex-col gap-4 bg-white lg:w-[55%] lg:gap-5 lg:border-r lg:border-neutral/60 lg:p-6">
            <Bone className="aspect-video w-full shrink-0 lg:rounded-2xl" />
            <div className="flex flex-col gap-4 px-5 sm:px-6 lg:p-0">
              <Bone className="h-7 w-2/3 rounded" />
              <Bone className="h-4 w-1/2 rounded" />
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-4 bg-white p-5 sm:p-6 lg:bg-transparent">
            <Bone className="-mx-5 h-11 sm:-mx-6" />
            <Bone className="h-12 w-full rounded" />
            <Bone className="h-12 w-full rounded" />
            <Bone className="h-12 w-full rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}
