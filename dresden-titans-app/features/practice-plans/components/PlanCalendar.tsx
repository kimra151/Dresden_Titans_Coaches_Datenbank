import Link from "next/link";
import { Plus } from "lucide-react";
import type { PlanSummary } from "@/features/practice-plans/actions/practice-plans";
import { formatDay, formatMinutes, monthDays, startOfMonth, today, weekDays } from "@/features/practice-plans/training-plan";
import { FOCUS_RING } from "./styles";

interface PlanCalendarProps {
  plans: PlanSummary[];
  view: "week" | "month";
  /** Ein beliebiger Tag der gezeigten Woche oder des gezeigten Monats */
  day: string;
}

export function PlanCalendar({ plans, view, day }: PlanCalendarProps) {
  const isMonth = view === "month";
  const days = isMonth ? monthDays(day) : weekDays(day);
  const now = today();

  const byDay = Map.groupBy(
    plans.toSorted((a, b) => a.startTime.localeCompare(b.startTime)),
    (plan) => plan.date
  );
  const undated = byDay.get(null) ?? [];

  return (
    <>
      {isMonth && (
        <div aria-hidden className="mb-1 grid grid-cols-7 text-center text-xs font-bold text-slate">
          {days.slice(0, 7).map((date) => (
            <span key={date}>{formatDay(date, { weekday: "short" })}</span>
          ))}
        </div>
      )}

      <ol
        className={`grid overflow-hidden bg-neutral/60 ${
          isMonth
            ? "grid-cols-7 gap-px rounded-2xl border border-neutral/60"
            : // Unter md eine randlose Liste auf Weiß, Linien statt Zwischenraum
              "-mx-4 grid-cols-1 bg-white md:mx-0 md:gap-px md:rounded-2xl md:border md:border-neutral/60 md:bg-neutral/60 lg:grid-cols-7"
        }`}
      >
        {days.map((date) => {
          const dayPlans = byDay.get(date) ?? [];
          const isOutside = isMonth && startOfMonth(date) !== startOfMonth(day);
          const longDay = formatDay(date, { weekday: "long", day: "numeric", month: "long" });
          return (
            <li
              key={date}
              className={`relative min-w-0 ${isOutside ? "bg-slate-50" : "bg-white"} ${
                isMonth
                  ? "flex min-h-16 flex-col gap-1.5 p-1.5 sm:p-2 md:min-h-28"
                  : "flex items-center gap-2 border-b border-neutral/60 px-4 py-0.5 md:grid md:grid-cols-[1fr_auto] md:content-start md:gap-1.5 md:border-0 md:p-2 lg:min-h-72"
              }`}
            >
              {isMonth ? (
                <div className="flex items-center justify-between gap-1">
                  {/* Schmal ist für Einträge kein Platz: Die ganze Zelle führt dann zur Woche */}
                  <Link
                    href={`/practice-plans?view=week&date=${date}`}
                    aria-current={date === now ? "date" : undefined}
                    aria-label={`Woche mit ${longDay}${dayPlans.length ? `, ${countLabel(dayPlans.length)}` : ""}`}
                    className={`rounded-lg px-1.5 py-0.5 text-sm font-bold hover:bg-ice md:max-lg:flex md:max-lg:size-11 md:max-lg:items-center md:max-lg:justify-center md:pointer-coarse:flex md:pointer-coarse:size-11 md:pointer-coarse:items-center md:pointer-coarse:justify-center max-md:after:absolute max-md:after:inset-0 ${FOCUS_RING} ${
                      date === now ? "bg-navy text-white hover:bg-primary" : isOutside ? "text-slate/70" : ""
                    }`}
                  >
                    {Number(date.slice(8))}
                  </Link>
                  <PlusLink date={date} longDay={longDay} className="max-md:hidden" />
                </div>
              ) : (
                <h3
                  aria-current={date === now ? "date" : undefined}
                  className={`w-24 shrink-0 rounded-lg px-2 py-0.5 text-sm font-bold md:w-auto md:justify-self-start md:px-1.5 ${date === now ? "bg-navy text-white max-md:text-center" : ""}`}
                >
                  {formatDay(date, { weekday: "short", day: "numeric", month: "numeric" })}
                </h3>
              )}

              {isMonth && dayPlans.length > 0 && (
                <span aria-hidden className="flex justify-center gap-1 md:hidden">
                  {dayPlans.slice(0, 3).map(({ id }) => (
                    <span key={id} className="h-1.5 w-1.5 rounded-full bg-primary" />
                  ))}
                </span>
              )}

              {dayPlans.length > 0 && (
                <ul className={`${isMonth ? "hidden space-y-1.5 md:block" : "min-w-0 flex-1 md:col-span-2 md:row-start-2 md:space-y-1.5"}`}>
                  {dayPlans.map((plan) => (
                    <li key={plan.id}>
                      <PlanLink plan={plan} isCompact={isMonth} />
                    </li>
                  ))}
                </ul>
              )}
              {!isMonth && (
                <PlusLink date={date} longDay={longDay} className="ml-auto md:col-start-2 md:row-start-1" />
              )}
            </li>
          );
        })}
      </ol>

      {undated.length > 0 && (
        <section aria-labelledby="undated-plans" className="mt-8">
          <h2 id="undated-plans" className="mb-3 font-montserrat text-xl font-bold">
            Noch ohne Datum
          </h2>
          <ul className="-mx-4 divide-y divide-neutral/60 bg-white md:mx-0 md:grid md:grid-cols-2 md:gap-2 md:divide-y-0 md:bg-transparent lg:grid-cols-4">
            {undated.map((plan) => (
              <li key={plan.id}>
                <PlanLink plan={plan} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

const countLabel = (count: number) => (count === 1 ? "1 Training" : `${count} Trainings`);

function PlusLink({ date, longDay, className }: { date: string; longDay: string; className: string }) {
  return (
    <Link
      href={`/practice-plans/new?date=${date}`}
      aria-label={`Training am ${longDay} anlegen`}
      title="Training anlegen"
      className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-slate transition-colors hover:bg-ice hover:text-primary max-lg:size-11 pointer-coarse:size-11 ${FOCUS_RING} ${className}`}
    >
      <Plus size={16} aria-hidden />
    </Link>
  );
}

/** Unter md eine Zeile mit der Uhrzeit links, ab md eine Markierung im Raster */
function PlanLink({ plan, isCompact = false }: { plan: PlanSummary; isCompact?: boolean }) {
  return (
    <Link
      href={`/practice-plans/${plan.id}`}
      title={plan.title}
      className={`block rounded-lg px-2 py-1.5 text-sm transition-colors max-lg:min-h-11 pointer-coarse:min-h-11 max-md:flex max-md:items-center max-md:gap-3 ${plan.date ? "max-md:px-0" : "max-md:px-4"} md:hover:bg-cyan/30 ${plan.date ? "md:bg-ice" : "md:bg-white"} ${FOCUS_RING}`}
    >
      {plan.date && <span className="font-bold tabular-nums text-primary max-md:w-12 max-md:shrink-0">{plan.startTime} </span>}
      <span className="min-w-0 md:contents">
        <span className={`font-bold ${isCompact ? "line-clamp-1" : "line-clamp-3"} break-words`}>{plan.title}</span>
        {!isCompact && (
          <span className="block text-slate md:mt-0.5">
            {[plan.team, formatMinutes(plan.minutes)].filter(Boolean).join(" · ")}
          </span>
        )}
      </span>
    </Link>
  );
}
