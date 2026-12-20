import Link from "next/link";
import { Trash2 } from "lucide-react";
import { getAdminDrills } from "@/features/admin/actions/admin";
import { contentHref, contentUrlSchema } from "@/features/admin/admin-content";
import { AdminContentFilters } from "@/features/admin/components/AdminContentFilters";
import { AdminContentTable } from "@/features/admin/components/AdminContentTable";
import { ErrorState } from "@/features/drills/components/ErrorState";
import { Pagination } from "@/features/drills/components/Pagination";

export const metadata = { title: "Inhalte verwalten | Coaches Vault" };

export default async function AdminContentPage({ searchParams }: PageProps<"/admin/content">) {
  const query = await searchParams;
  const filters = contentUrlSchema.parse(query);
  const result = await getAdminDrills(query);

  const tab = (trash: boolean) => ({
    href: contentHref({ ...contentUrlSchema.parse({}), trash }),
    "aria-current": filters.trash === trash ? ("page" as const) : undefined,
    className: `flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold max-lg:min-h-11 pointer-coarse:min-h-11 outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-primary/40 ${
      filters.trash === trash
        ? "border-navy bg-navy text-white"
        : "border-neutral/80 bg-white text-slate hover:border-primary/40 hover:text-navy"
    }`,
  });

  return (
    <div className="page-container">
      <h1 className="mb-1 text-3xl font-bold text-navy">Inhalte verwalten</h1>
      <p className="mb-6 text-slate">
        {filters.trash
          ? "Gelöschte Drills sind für Coaches unsichtbar, auch in Playlists. Beim Wiederherstellen behalten sie ihren Status."
          : "Alle Drills, auch Entwürfe und abgelehnte."}
      </p>

      {!result.success ? (
        <ErrorState message={result.error} />
      ) : (
        <>
          <nav aria-label="Bereich" className="mb-4 flex flex-wrap gap-2">
            <Link {...tab(false)}>Drills</Link>
            <Link {...tab(true)}>
              <Trash2 size={14} aria-hidden /> Papierkorb
              <span className="text-xs tabular-nums">{result.trashCount}</span>
            </Link>
          </nav>

          <AdminContentFilters active={filters} total={result.total} />
          {/* key: Auswahl und Meldungen gehören zu genau dieser Ansicht */}
          <AdminContentTable key={contentHref(filters)} drills={result.drills} filters={filters} />

          {result.totalPages > 1 && (
            <Pagination
              current={result.page}
              totalPages={result.totalPages}
              href={(page) => contentHref({ ...filters, page })}
            />
          )}
        </>
      )}
    </div>
  );
}
