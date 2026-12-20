import Link from "next/link";
import { ChartColumn, ClipboardCheck, FolderOpen, Settings, UserPlus, Users, Video } from "lucide-react";
import { DASHBOARD_RANGES, dashboardUrlSchema, getAdminDashboard, type Activity } from "@/features/admin/admin-dashboard";
import { formatDay } from "@/features/practice-plans/training-plan";
import { ViewsChart } from "@/features/admin/components/ViewsChart";
import { DrillStatusBadge } from "@/features/drills/components/DrillStatusBadge";
import { ErrorState } from "@/features/drills/components/ErrorState";

export const metadata = { title: "Admin | Coaches Vault" };

const FOCUS = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";
const TAP = "max-lg:min-h-11 pointer-coarse:min-h-11";
const CARD = "rounded-2xl border border-neutral/60 bg-white shadow-sm";

const timeFormat = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Berlin",
});

const AREAS = [
  { href: "/admin/reviews", label: "Drills prüfen", icon: ClipboardCheck },
  { href: "/admin/content", label: "Inhalte", icon: FolderOpen },
  { href: "/admin/analytics", label: "Auswertung", icon: ChartColumn },
  { href: "/admin/users", label: "Coaches", icon: Users },
  { href: "/admin/settings", label: "Einstellungen", icon: Settings },
];

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const { days } = dashboardUrlSchema.parse(await searchParams);
  const result = await getAdminDashboard(Number(days));

  return (
    <div className="page-container">
      <div className="mb-8 flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <h1 className="mb-1 text-3xl font-bold text-navy">Admin Dashboard</h1>
          <p className="text-slate">Was im Coaches Vault gerade passiert.</p>
        </div>
        <nav aria-label="Admin-Bereiche" className="flex flex-wrap gap-2">
          {AREAS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2 rounded-xl border border-neutral bg-white px-4 py-2.5 ${TAP} text-sm font-bold text-navy transition-colors hover:border-primary/40 hover:text-primary ${FOCUS}`}
            >
              <Icon size={16} aria-hidden /> {label}
            </Link>
          ))}
        </nav>
      </div>

      {result.success ? <Dashboard data={result} days={days} /> : <ErrorState message={result.error} />}
    </div>
  );
}

type DashboardData = Extract<Awaited<ReturnType<typeof getAdminDashboard>>, { success: true }>;

function Dashboard({ data, days }: { data: DashboardData; days: string }) {
  const { kpis, categories, viewsByDay, topDrills, activities } = data;
  const totalViews = viewsByDay.reduce((sum, row) => sum + row.views, 0);
  const mostDrills = Math.max(1, ...categories.map((category) => category.drills));
  const chartData = viewsByDay.map(({ day, views }) => ({
    label: formatDay(day, days === "7" ? { weekday: "short", day: "numeric" } : { day: "numeric", month: "short" }),
    views,
  }));

  return (
    <>
      {/* Zeilen statt Karten. Wartende Reviews stehen vorn und groß, sie sind der Anlass für den Besuch. */}
      <ul className="mb-6 divide-y divide-neutral/60 border-y border-neutral/60 xl:grid xl:grid-cols-4 xl:divide-x xl:divide-y-0">
        <Kpi href="/admin/reviews" label="Warten auf Prüfung" value={kpis.pendingReviews} highlight />
        <Kpi href="/drills" label="Drills in der Bibliothek" value={kpis.libraryDrills} />
        <Kpi href="/admin/users" label={`von ${kpis.totalCoaches} Coaches in 30 Tagen aktiv`} value={kpis.activeCoaches} />
        <Kpi label="Drill-Aufrufe heute" value={kpis.viewsToday} />
      </ul>

      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section aria-labelledby="views" className={`${CARD} min-w-0 p-5 md:p-6 xl:col-span-2`}>
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="views" className="font-bold text-navy">Drill-Aufrufe</h2>
              <p className="text-sm text-slate">
                {totalViews.toLocaleString("de-DE")} in den letzten {days} Tagen
              </p>
            </div>
            <nav aria-label="Zeitraum" className="flex rounded-xl border border-neutral p-1">
              {DASHBOARD_RANGES.map((range) => (
                <Link
                  key={range}
                  href={range === "7" ? "/admin" : `/admin?days=${range}`}
                  scroll={false}
                  aria-current={range === days ? "page" : undefined}
                  className={`flex items-center rounded-lg px-3 py-1.5 ${TAP} text-sm font-bold transition-colors ${FOCUS} ${
                    range === days ? "bg-navy text-white" : "text-slate hover:bg-ice"
                  }`}
                >
                  {range} Tage
                </Link>
              ))}
            </nav>
          </div>
          {totalViews > 0 ? (
            <>
              <ViewsChart data={chartData} />
              <div className="sr-only">
                <table>
                  <caption>Drill-Aufrufe pro Tag</caption>
                  <thead><tr><th scope="col">Tag</th><th scope="col">Aufrufe</th></tr></thead>
                  <tbody>
                    {viewsByDay.map(({ day, views }) => (
                      <tr key={day}><th scope="row">{formatDay(day)}</th><td>{views}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="flex h-[280px] items-center justify-center text-center text-sm text-slate">
              In diesem Zeitraum hat niemand einen Drill geöffnet.
            </p>
          )}
        </section>

        <section aria-labelledby="categories" className={`${CARD} p-5 md:p-6`}>
          <h2 id="categories" className="font-bold text-navy">Drills nach Kategorie</h2>
          <p className="mb-4 text-sm text-slate">Nur freigegebene Drills</p>
          <ul className="space-y-1">
            {categories.map(({ key, label, drills }) => (
              <li key={key}>
                <Link href={`/drills?category=${key}`} prefetch={false} className={`block rounded-lg px-2 py-1.5 ${TAP} transition-colors hover:bg-ice/60 ${FOCUS}`}>
                  <span className="flex justify-between gap-3 text-sm text-navy">
                    <span>{label}</span>
                    <span className="font-bold tabular-nums">{drills}</span>
                  </span>
                  <span className="mt-1 block h-2 overflow-hidden rounded-r bg-ice" aria-hidden>
                    <span className="block h-full rounded-r bg-primary" style={{ width: `${(drills / mostDrills) * 100}%` }} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section aria-labelledby="activity" className={`${CARD} min-w-0 p-5 md:p-6 xl:col-span-2`}>
          <h2 id="activity" className="mb-4 font-bold text-navy">Letzte Aktivitäten</h2>
          {activities.length > 0 ? (
            <ul className="space-y-1">
              {activities.map((activity) => (
                <li key={`${activity.type}-${activity.id}`}><ActivityRow activity={activity} /></li>
              ))}
            </ul>
          ) : (
            <p className="py-8 text-center text-sm text-slate">Noch keine Aktivitäten.</p>
          )}
        </section>

        <section aria-labelledby="top" className={`${CARD} min-w-0 p-5 md:p-6`}>
          <h2 id="top" className="font-bold text-navy">Meistgesehene Drills</h2>
          <p className="mb-4 text-sm text-slate">Letzte {days} Tage</p>
          {topDrills.length > 0 ? (
            <ol className="space-y-1">
              {topDrills.map((drill, index) => (
                <li key={drill.id}>
                  <Link
                    href={`/drills/${drill.id}`}
                    prefetch={false}
                    className={`flex items-center gap-3 rounded-lg px-2 py-2 ${TAP} text-sm text-navy transition-colors hover:bg-ice/60 ${FOCUS}`}
                  >
                    <span className="w-4 shrink-0 text-slate tabular-nums" aria-hidden>{index + 1}</span>
                    <span className="min-w-0 flex-1 truncate font-bold">{drill.title}</span>
                    <span className="shrink-0 tabular-nums">
                      {drill.views.toLocaleString("de-DE")} <span className="sr-only">Aufrufe</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-8 text-center text-sm text-slate">Noch keine Aufrufe.</p>
          )}
        </section>
      </div>
    </>
  );
}

function Kpi({ href, label, value, highlight }: { href?: string; label: string; value: number; highlight?: boolean }) {
  const content = (
    <>
      <span className={`min-w-12 shrink-0 font-bold tabular-nums text-navy ${highlight ? "text-3xl" : "text-xl"}`}>
        {value.toLocaleString("de-DE")}
      </span>
      <span className="min-w-0 text-sm text-slate">{label}</span>
    </>
  );
  const className = `flex items-center gap-4 px-2 py-3 ${TAP} xl:px-4`;
  return (
    <li>
      {href ? (
        <Link href={href} className={`${className} transition-colors hover:bg-ice/60 ${FOCUS}`}>{content}</Link>
      ) : (
        <div className={className}>{content}</div>
      )}
    </li>
  );
}

function ActivityRow({ activity }: { activity: Activity }) {
  const isDrill = activity.type === "drill";
  const Icon = isDrill ? Video : UserPlus;
  return (
    <Link
      href={isDrill ? `/admin/reviews/${activity.id}` : "/admin/users"}
      prefetch={false} // Sonst lädt jede Zeile beim Öffnen eine ganze Seite vor
      className={`flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-ice/60 ${FOCUS}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ice text-primary" aria-hidden>
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-navy">{isDrill ? activity.title : activity.name}</span>
        <span className="block text-xs text-slate">
          {isDrill ? `Eingereicht von ${activity.authorName}` : "Neu dabei"}
          <span className="hidden sm:inline"> · </span>
          <span className="block sm:inline">{timeFormat.format(activity.at)}</span>
        </span>
      </span>
      {isDrill && <DrillStatusBadge status={activity.status} />}
    </Link>
  );
}
