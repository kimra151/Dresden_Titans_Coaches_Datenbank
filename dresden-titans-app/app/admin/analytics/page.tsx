import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import { ANALYTICS_RANGES, analyticsUrlSchema, summarize, type Summary } from "@/features/admin/analytics";
import { getAnalytics } from "@/features/admin/admin-analytics";
import { CATEGORY_LABELS } from "@/features/drills/labels";
import { formatDay } from "@/features/practice-plans/training-plan";
import { AnalyticsPdfButton } from "@/features/admin/components/AnalyticsPdfButton";
import { FOCUS } from "@/features/admin/components/styles";
import { ErrorState } from "@/features/drills/components/ErrorState";

export const metadata = { title: "Auswertung | Coaches Vault" };

const TAP = "max-lg:min-h-11 pointer-coarse:min-h-11";
const CARD = "rounded-2xl border border-neutral/60 bg-white shadow-sm";
const BUTTON = `flex items-center gap-2 rounded-xl border border-neutral bg-white px-4 py-2.5 ${TAP} text-sm font-bold text-navy transition-colors hover:border-primary/40 hover:text-primary ${FOCUS}`;
const TH = "py-2 text-xs font-bold text-slate";

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  const { days } = analyticsUrlSchema.parse(await searchParams);
  const result = await getAnalytics(Number(days));
  const summary = result.success ? summarize(result.drills) : null;

  return (
    <div className="page-container">
      <Link href="/admin" className={`mb-4 inline-flex items-center gap-2 rounded ${TAP} text-sm font-semibold text-slate transition-colors hover:text-primary ${FOCUS}`}>
        <ArrowLeft size={16} aria-hidden /> Zurück zum Dashboard
      </Link>
      <div className="mb-8 flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <h1 className="mb-1 text-3xl font-bold text-navy">Auswertung</h1>
          <p className="text-slate">
            {result.success ? `${formatDay(result.firstDay)} bis ${formatDay(result.lastDay)}` : "Was Coaches im Vault ansehen."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Zeitraum" className="flex rounded-xl border border-neutral bg-white p-1">
            {ANALYTICS_RANGES.map((range) => (
              <Link
                key={range}
                href={`/admin/analytics?days=${range}`}
                aria-current={range === days ? "page" : undefined}
                className={`flex items-center rounded-lg px-3 py-1.5 ${TAP} text-sm font-bold transition-colors ${FOCUS} ${range === days ? "bg-navy text-white" : "text-slate hover:bg-ice"}`}
              >
                {range} Tage
              </Link>
            ))}
          </nav>
          {result.success && summary && (
            <>
              {/* Normaler Link statt next/link: Der Export ist keine Seite. Ohne `download`, damit Clerk eine abgelaufene Sitzung erneuern kann */}
              <a href={`/admin/analytics/export?days=${days}`} className={BUTTON}>
                <Download size={16} aria-hidden /> CSV
              </a>
              <AnalyticsPdfButton
                className={BUTTON}
                report={{
                  summary,
                  firstDay: result.firstDay,
                  lastDay: result.lastDay,
                  activeCoaches: result.activeCoaches,
                  totalCoaches: result.totalCoaches,
                }}
              />
            </>
          )}
        </div>
      </div>

      {result.success && summary ? (
        <Report summary={summary} days={days} activeCoaches={result.activeCoaches} totalCoaches={result.totalCoaches} />
      ) : (
        !result.success && <ErrorState message={result.error} />
      )}
    </div>
  );
}

function Report({ summary, days, activeCoaches, totalCoaches }: {
  summary: Summary; days: string; activeCoaches: number; totalCoaches: number;
}) {
  const { topDrills, authors, categories } = summary;
  const period = `Letzte ${days} Tage`;
  const mostViews = Math.max(1, ...topDrills.map((drill) => drill.views));
  const mostDrills = Math.max(1, ...categories.map((category) => category.drills));
  const kpis = [
    [summary.totalViews, "Aufrufe im Zeitraum"],
    [activeCoaches, `von ${totalCoaches} Coaches haben Drills angesehen`],
    [summary.newDrills, "neu eingereichte Drills (nur freigegebene)"],
    [summary.unseenDrills, "Drills ohne Aufruf im Zeitraum"],
  ] as const;

  return (
    <>
      <div className="mb-6 divide-y divide-neutral/60 border-y border-neutral/60 xl:grid xl:grid-cols-4 xl:divide-x xl:divide-y-0">
        {kpis.map(([value, label]) => (
          <div key={label} className={"flex min-w-0 items-center gap-4 px-2 py-3 xl:px-4"}>
            <span className="min-w-12 shrink-0 text-xl font-bold tabular-nums text-navy">{value.toLocaleString("de-DE")}</span>
            <span className="min-w-0 text-sm text-slate">{label}</span>
          </div>
        ))}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section aria-labelledby="top" className={`${CARD} min-w-0 p-5 md:p-6`}>
          <h2 id="top" className="font-bold text-navy">Meistgesehene Drills</h2>
          <p className="mb-4 text-sm text-slate">{period}, nur freigegebene Drills</p>
          {topDrills.length > 0 ? (
            <ol className="space-y-1">
              {topDrills.map((drill, index) => (
                <li key={drill.id}>
                  <Link href={`/drills/${drill.id}`} prefetch={false} className={`block rounded-lg px-2 py-1.5 ${TAP} text-sm text-navy transition-colors hover:bg-ice/60 ${FOCUS}`}>
                    <span className="flex items-center gap-3">
                      <span className="w-5 shrink-0 text-slate tabular-nums" aria-hidden>{index + 1}</span>
                      <span className="min-w-0 flex-1 truncate font-bold">{drill.title}</span>
                      <span className="shrink-0 tabular-nums">
                        {drill.views.toLocaleString("de-DE")} <span className="sr-only">Aufrufe</span>
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate pl-8 text-xs text-slate">
                      {drill.authorName} · {CATEGORY_LABELS[drill.category]}
                    </span>
                    <span className="ml-8 mt-1 block h-2 overflow-hidden rounded-r bg-ice" aria-hidden>
                      <span className="block h-full rounded-r bg-primary" style={{ width: `${(drill.views / mostViews) * 100}%` }} />
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-8 text-center text-sm text-slate">In diesem Zeitraum wurde noch kein Drill angesehen.</p>
          )}
        </section>

        <section aria-labelledby="coaches" className={`${CARD} min-w-0 p-5 md:p-6`}>
          <h2 id="coaches" className="font-bold text-navy">Coach-Ranking</h2>
          <p className="mb-4 text-sm text-slate">{period}. Ohne Aufrufe der eigenen Drills durch den Coach selbst. Drills: Gesamtbestand.</p>
          {authors.length > 0 ? (
            <table className="w-full text-sm text-navy">
              <thead>
                <tr><th scope="col" className={`${TH} pr-3 text-left`}>Platz</th><th scope="col" className={`${TH} w-full pr-3 text-left`}>Coach</th><th scope="col" className={`${TH} pr-3 text-right`}>Drills</th><th scope="col" className={`${TH} text-right`}>Aufrufe</th></tr>
              </thead>
              <tbody>
                {authors.slice(0, 10).map((author, index) => (
                  <tr key={author.id} className="border-t border-neutral/60">
                    <td className="py-2 pr-3 tabular-nums">{index + 1}</td>
                    <th scope="row" className="max-w-0 truncate py-2 pr-3 text-left font-bold">{author.name}</th>
                    <td className="py-2 pr-3 text-right tabular-nums">{author.drills}</td>
                    <td className="py-2 text-right tabular-nums">{author.views.toLocaleString("de-DE")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="py-8 text-center text-sm text-slate">Noch hat kein Coach einen freigegebenen Drill.</p>
          )}
        </section>
      </div>

      <section aria-labelledby="categories" className={`${CARD} min-w-0 p-5 md:p-6`}>
        <h2 id="categories" className="font-bold text-navy">Drills nach Kategorie</h2>
        <p className="mb-4 text-sm text-slate">Drills: Gesamtbestand, nur freigegeben. Aufrufe: letzte {days} Tage.</p>
        <table className="w-full text-sm text-navy">
          <thead>
            <tr><th scope="col" className={`${TH} w-full pr-3 text-left`}>Kategorie</th><th scope="col" className={`${TH} pr-3 text-right`}>Drills</th><th scope="col" className={`${TH} text-right`}>Aufrufe</th></tr>
          </thead>
          <tbody>
            {categories.map(({ key, label, drills, views }) => (
              <tr key={key} className="border-t border-neutral/60">
                <th scope="row" className="py-2 pr-3 text-left font-bold">
                  {label}
                  <span className="mt-1 block h-2 overflow-hidden rounded-r bg-ice" aria-hidden>
                    <span className="block h-full rounded-r bg-primary" style={{ width: `${(drills / mostDrills) * 100}%` }} />
                  </span>
                </th>
                <td className="py-2 pr-3 text-right tabular-nums">{drills}</td>
                <td className="py-2 text-right tabular-nums">{views.toLocaleString("de-DE")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
