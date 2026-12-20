import { Suspense } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { PageHeader } from "@/features/drills/components/PageHeader";
import { getPracticePlans } from "@/features/practice-plans/actions/practice-plans";
import { PlanCalendar } from "@/features/practice-plans/components/PlanCalendar";
import { PlanListSkeleton } from "@/features/practice-plans/components/PlanListSkeleton";
import { PracticePlanList } from "@/features/practice-plans/components/PracticePlanList";
import { FOCUS_RING, PRIMARY, SECONDARY } from "@/features/practice-plans/components/styles";
import { addDays, calendarWeek, formatDay, parseDay, startOfMonth, today, weekDays } from "@/features/practice-plans/training-plan";

const VIEWS = { week: "Woche", month: "Monat", list: "Liste" };
type View = keyof typeof VIEWS;

interface PracticePlansPageProps {
  searchParams: Promise<{ view?: string | string[]; date?: string | string[] }>;
}

export default async function PracticePlansPage({ searchParams }: PracticePlansPageProps) {
  const params = await searchParams;
  const view: View = params.view === "month" || params.view === "list" ? params.view : "week";
  const day = parseDay(params.date) ?? today();

  return (
    <div className="page-container">
      <PageHeader
        icon={CalendarDays}
        title="Trainingspläne"
        text="Plane deine Trainingseinheiten mit Drills, Zeitachse und PDF-Export."
        action={
          <Link href="/practice-plans/new" className={PRIMARY}>
            <Plus size={16} aria-hidden /> Neuer Plan
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Ansicht" className="flex rounded-xl border border-neutral bg-white p-1">
          {Object.entries(VIEWS).map(([value, label]) => (
            <Link
              key={value}
              href={`/practice-plans?view=${value}&date=${day}`}
              aria-current={value === view ? "page" : undefined}
              className={`flex items-center rounded-lg px-4 py-1.5 text-sm font-bold transition-colors max-lg:min-h-11 pointer-coarse:min-h-11 ${FOCUS_RING} ${
                value === view ? "bg-navy text-white" : "text-slate hover:bg-ice"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
        {view !== "list" && <PeriodNav view={view} day={day} />}
      </div>

      <Suspense fallback={<PlanListSkeleton />}>
        <Plans view={view} day={day} />
      </Suspense>
    </div>
  );
}

function PeriodNav({ view, day }: { view: "week" | "month"; day: string }) {
  const isWeek = view === "week";
  const step = (direction: 1 | -1) => (isWeek ? addDays(day, 7 * direction) : startOfMonth(day, direction));
  const href = (date: string) => `/practice-plans?view=${view}&date=${date}`;
  const [monday, , , , , , sunday] = weekDays(day);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <h2 className="font-montserrat text-base font-bold">
        {isWeek
          ? `KW ${calendarWeek(day)} · ${formatDay(monday, { day: "numeric", month: "numeric" })} – ${formatDay(sunday, { day: "numeric", month: "numeric", year: "numeric" })}`
          : formatDay(day, { month: "long", year: "numeric" })}
      </h2>
      <div className="flex gap-2">
        <Link href={href(step(-1))} aria-label={isWeek ? "Vorherige Woche" : "Vorheriger Monat"} className={SECONDARY}>
          <ChevronLeft size={16} aria-hidden />
        </Link>
        <Link href={href(today())} className={SECONDARY}>
          Heute
        </Link>
        <Link href={href(step(1))} aria-label={isWeek ? "Nächste Woche" : "Nächster Monat"} className={SECONDARY}>
          <ChevronRight size={16} aria-hidden />
        </Link>
      </div>
    </div>
  );
}

async function Plans({ view, day }: { view: View; day: string }) {
  const result = await getPracticePlans();
  if (!result.success) {
    return (
      <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm font-semibold text-red-800">
        {result.error}
      </p>
    );
  }
  return view === "list" ? (
    <PracticePlanList plans={result.plans} />
  ) : (
    <PlanCalendar plans={result.plans} view={view} day={day} />
  );
}
