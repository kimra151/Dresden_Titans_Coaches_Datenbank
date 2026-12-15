import type { ReactNode } from "react";
import { ALL_CATEGORIES } from "@/lib/utils/labels";

// Platzhalter mit den Maßen der echten Komponenten, damit beim Austausch nichts springt.
// Wer dort Abstände oder Höhen ändert, zieht sie hier nach.

const CARD = "flex bg-white rounded-2xl overflow-hidden border border-neutral/60";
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
        <Bone className="h-5 w-32 mb-6 mx-1 rounded" />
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
    <div className={`${CARD} flex-col`}>
      <Bone className="aspect-[16/10] w-full" />
      <div className="p-5">
        <Bone className="h-[26px] w-20 mb-3 rounded-lg" />
        {/* Titel, zwei Zeilen */}
        <div className="h-11 mb-3 flex flex-col justify-around">
          <Bone className="h-4 w-full rounded" />
          <Bone className="h-4 w-2/3 rounded" />
        </div>
        <div className="pt-3 border-t border-neutral/40">
          <AuthorSkeleton />
        </div>
      </div>
    </div>
  );
}

/** Raster-Ansicht, siehe DrillGrid */
export function DrillGridSkeleton() {
  return (
    <ResultsSkeleton className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {Array.from({ length: COUNT }, (_, i) => (
        <DrillCardSkeleton key={i} />
      ))}
    </ResultsSkeleton>
  );
}

/** Listen-Ansicht, siehe DrillListCard */
export function DrillListSkeleton() {
  return (
    <ResultsSkeleton className="flex flex-col gap-3">
      {Array.from({ length: COUNT }, (_, i) => (
        <div key={i} className={CARD}>
          <Bone className="w-28 sm:w-52 shrink-0" />
          <div className="flex-1 min-w-0 p-4">
            <div className="flex items-center justify-between gap-3 mb-2">
              <Bone className="h-[26px] w-36 max-w-full rounded-lg" />
              <div className="hidden sm:block">
                <AuthorSkeleton />
              </div>
            </div>
            {/* Am Handy brechen die meisten Titel um */}
            <Bone className="h-11 sm:h-[22px] w-2/3 rounded" />
            {/* Beschreibung, zwei Zeilen */}
            <div className="h-[42px] mt-1 max-w-3xl flex flex-col justify-around">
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
      className="mb-10 flex flex-col gap-4 rounded-2xl border border-neutral/60 bg-white p-4 shadow-lg shadow-navy/5"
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
        className="flex h-dvh w-full flex-col overflow-hidden bg-white md:h-[90dvh] md:w-[calc(100%-3rem)] md:max-w-6xl md:rounded-3xl md:bg-slate-50 md:shadow-2xl"
      >
        <div className="flex h-[calc(61px+env(safe-area-inset-top))] shrink-0 items-center gap-2 border-b border-neutral/60 bg-white px-5 pt-[env(safe-area-inset-top)] md:h-[61px] md:px-6 md:pt-0">
          <Bone className="h-[26px] w-24 rounded-lg" />
          <Bone className="h-[26px] w-20 rounded-lg" />
        </div>
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="flex flex-col gap-5 bg-white p-5 sm:p-6 lg:w-[55%] lg:border-r lg:border-neutral/60">
            <Bone className="h-7 w-2/3 rounded" />
            <Bone className="aspect-video w-full shrink-0 rounded-2xl" />
            <div className="flex items-center gap-3">
              <Bone className="h-10 w-10 rounded-xl" />
              <Bone className="h-4 w-28 rounded" />
            </div>
            <Bone className="h-8 w-1/2 rounded-lg" />
            <Bone className="h-20 w-full rounded-xl" />
          </div>
          <div className="hidden flex-1 flex-col gap-5 p-6 lg:flex">
            <Bone className="h-12 w-full rounded-xl" />
            <Bone className="h-16 w-full rounded-xl" />
            <Bone className="h-16 w-full rounded-xl" />
            <Bone className="h-16 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
