import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { getPracticePlans } from "@/lib/actions/practice-plans";
import { PlanCalendar } from "@/components/practice-plans/PlanCalendar";
import { PlanListSkeleton } from "@/components/practice-plans/PlanListSkeleton";
import { PracticePlanList } from "@/components/practice-plans/PracticePlanList";
import { FOCUS_RING, PRIMARY, SECONDARY } from "@/components/practice-plans/styles";
import { addDays, calendarWeek, formatDay, parseDay, startOfMonth, today, weekDays } from "@/lib/training-plan";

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
    <div className="mx-auto max-w-[1400px] pb-16">
      <header className="mb-6 mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-montserrat text-2xl font-bold uppercase tracking-tight sm:text-3xl">Trainingspläne</h1>
          <p className="mt-1 text-[15px] text-slate">Plane deine Trainingseinheiten mit Drills, Zeitachse und PDF-Export.</p>
        </div>
        <Link href="/practice-plans/new" className={PRIMARY}>
          <Plus size={16} aria-hidden /> Neuer Plan
        </Link>
      </header>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Ansicht" className="flex rounded-xl border border-neutral bg-white p-1">
          {Object.entries(VIEWS).map(([value, label]) => (
            <Link
              key={value}
              href={`/practice-plans?view=${value}&date=${day}`}
              aria-current={value === view ? "page" : undefined}
              className={`rounded-lg px-4 py-1.5 text-[13px] font-bold transition-colors ${FOCUS_RING} ${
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
