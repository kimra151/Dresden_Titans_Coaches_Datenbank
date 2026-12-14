import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { visiblePages } from "@/lib/drill-filters";

const ITEM =
  "min-w-10 h-10 flex items-center justify-center rounded-xl border text-[13px] font-bold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";
const IDLE = "bg-white border-neutral/80 text-slate hover:text-navy hover:border-primary/40";

interface PaginationProps {
  current: number;
  totalPages: number;
  /** Link auf eine Seite. Ein Anker darin springt zum Anfang der Treffer statt unten zu bleiben. */
  href: (page: number) => string;
}

export function Pagination({ current, totalPages, href }: PaginationProps) {
  const arrow = (page: number, label: string, icon: ReactNode) =>
    page < 1 || page > totalPages ? (
      <span className={`${ITEM} bg-white border-neutral/80 text-slate opacity-30`} aria-hidden>
        {icon}
      </span>
    ) : (
      <Link href={href(page)} aria-label={label} className={`${ITEM} ${IDLE}`}>
        {icon}
      </Link>
    );

  return (
    <nav aria-label="Seiten" className="flex items-center justify-center gap-2 mt-12">
      {arrow(current - 1, "Vorherige Seite", <ChevronLeft size={18} aria-hidden />)}

      {/* Auf dem Handy ist für die Seitenzahlen kein Platz */}
      <span className="sm:hidden px-3 text-[13px] font-bold text-navy">
        {current} / {totalPages}
      </span>
      <div className="hidden sm:flex items-center gap-1.5">
        {visiblePages(current, totalPages).map((page, index) =>
          page === null ? (
            <span key={`gap-${index}`} className="min-w-10 text-center text-[13px] font-bold text-slate" aria-hidden>
              …
            </span>
          ) : (
            <Link
              key={page}
              href={href(page)}
              aria-label={`Seite ${page}`}
              aria-current={page === current ? "page" : undefined}
              className={`${ITEM} px-3 ${page === current ? "bg-navy border-navy text-white" : IDLE}`}
            >
              {page}
            </Link>
          ),
        )}
      </div>

      {arrow(current + 1, "Nächste Seite", <ChevronRight size={18} aria-hidden />)}
    </nav>
  );
}
