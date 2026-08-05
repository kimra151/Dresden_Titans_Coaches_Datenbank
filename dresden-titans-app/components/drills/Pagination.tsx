"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
}

export function Pagination({ currentPage, totalPages }: PaginationProps) {
  const router = useRouter();

  const goToPage = (page: number) => {
    const params = new URLSearchParams(window.location.search);
    if (page === 1) params.delete("page");
    else params.set("page", String(page));
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const getVisiblePages = () => {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (currentPage <= 3) {
      pages.push(1, 2, 3, 4, "...", totalPages);
    } else if (currentPage >= totalPages - 2) {
      pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
    }
    return pages;
  };

  const visiblePages = getVisiblePages();

  return (
    <div className="flex items-center justify-center gap-2 mt-10">
      <button
        onClick={() => goToPage(currentPage - 1)}
        disabled={currentPage <= 1}
        className="w-10 h-10 flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        aria-label="Vorherige Seite"
      >
        <ChevronLeft size={18} />
      </button>

      {visiblePages.map((page, idx) => (
        <button
          key={`${page}-${idx}`}
          onClick={() => typeof page === "number" ? goToPage(page) : undefined}
          disabled={page === "..."}
          className={`min-w-[40px] h-10 px-3 flex items-center justify-center rounded-xl text-[13px] font-bold transition-all ${
            page === currentPage
              ? "bg-[#0B1F3A] text-white shadow-md"
              : page === "..."
              ? "text-slate-400 cursor-default"
              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300"
          }`}
        >
          {page}
        </button>
      ))}

      <button
        onClick={() => goToPage(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="w-10 h-10 flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        aria-label="Nächste Seite"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
