import Link from "next/link";
import { Plus } from "lucide-react";
import type { PlanSummary } from "@/lib/actions/practice-plans";
import { formatDay, formatMinutes, monthDays, startOfMonth, today, weekDays } from "@/lib/training-plan";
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
        className={`grid overflow-hidden rounded-2xl border border-neutral/60 bg-neutral/60 gap-px ${
          isMonth ? "grid-cols-7" : "grid-cols-1 lg:grid-cols-7"
        }`}
      >
        {days.map((date) => {
          const dayPlans = byDay.get(date) ?? [];
          const isOutside = isMonth && startOfMonth(date) !== startOfMonth(day);
          const longDay = formatDay(date, { weekday: "long", day: "numeric", month: "long" });
          return (
            <li
              key={date}
              className={`relative flex min-w-0 flex-col gap-1.5 p-1.5 sm:p-2 ${isOutside ? "bg-slate-50" : "bg-white"} ${
                isMonth ? "min-h-16 md:min-h-28" : "lg:min-h-72"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                {isMonth ? (
                  // Schmal ist für Einträge kein Platz: Die ganze Zelle führt dann zur Woche
                  <Link
                    href={`/practice-plans?view=week&date=${date}`}
                    aria-current={date === now ? "date" : undefined}
                    aria-label={`Woche mit ${longDay}${dayPlans.length ? `, ${countLabel(dayPlans.length)}` : ""}`}
                    className={`rounded-lg px-1.5 py-0.5 text-[13px] font-bold hover:bg-ice max-md:after:absolute max-md:after:inset-0 ${FOCUS_RING} ${
                      date === now ? "bg-navy text-white hover:bg-primary" : isOutside ? "text-slate/70" : ""
                    }`}
                  >
                    {Number(date.slice(8))}
                  </Link>
                ) : (
                  <h3
                    aria-current={date === now ? "date" : undefined}
                    className={`rounded-lg px-1.5 py-0.5 text-[13px] font-bold ${date === now ? "bg-navy text-white" : ""}`}
                  >
                    {formatDay(date, { weekday: "short", day: "numeric", month: "numeric" })}
                  </h3>
                )}
                <Link
                  href={`/practice-plans/new?date=${date}`}
                  aria-label={`Training am ${longDay} anlegen`}
                  title="Training anlegen"
                  className={`rounded-lg p-1.5 text-slate transition-colors hover:bg-ice hover:text-primary ${FOCUS_RING} ${
                    isMonth ? "hidden md:block" : ""
                  }`}
                >
                  <Plus size={14} aria-hidden />
                </Link>
              </div>

              {isMonth && dayPlans.length > 0 && (
                <span aria-hidden className="flex justify-center gap-1 md:hidden">
                  {dayPlans.slice(0, 3).map(({ id }) => (
                    <span key={id} className="h-1.5 w-1.5 rounded-full bg-primary" />
                  ))}
                </span>
              )}

              {dayPlans.length > 0 && (
                <ul className={`space-y-1.5 ${isMonth ? "hidden md:block" : ""}`}>
                  {dayPlans.map((plan) => (
                    <li key={plan.id}>
                      <PlanLink plan={plan} isCompact={isMonth} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>

      {undated.length > 0 && (
        <section aria-labelledby="undated-plans" className="mt-8">
          <h2 id="undated-plans" className="mb-3 font-montserrat text-lg font-bold">
            Noch ohne Datum
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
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

function PlanLink({ plan, isCompact = false }: { plan: PlanSummary; isCompact?: boolean }) {
  return (
    <Link
      href={`/practice-plans/${plan.id}`}
      title={plan.title}
      className={`block rounded-lg border-l-4 border-primary px-2 py-1.5 text-xs transition-colors hover:bg-cyan/30 ${plan.date ? "bg-ice" : "bg-white"} ${FOCUS_RING}`}
    >
      {plan.date && <span className="font-bold text-primary">{plan.startTime} </span>}
      <span className={`font-bold ${isCompact ? "line-clamp-1" : "line-clamp-3 text-[13px]"} break-words`}>{plan.title}</span>
      {!isCompact && (
        <span className="mt-0.5 block text-slate">
          {[plan.team, formatMinutes(plan.minutes)].filter(Boolean).join(" · ")}
        </span>
      )}
    </Link>
  );
}
