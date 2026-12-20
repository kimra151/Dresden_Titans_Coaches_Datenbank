import { Play, PlusCircle, ChevronRight, Clock } from 'lucide-react';
import Link from 'next/link';
import { getPracticePlans } from '@/features/practice-plans/actions/practice-plans';
import { getCurrentUser } from '@/features/auth/auth';
import { addDays, formatDay, today, upcomingPlans } from '@/features/practice-plans/training-plan';

// --- Beispieldaten für Playlisten, Masterclass und neue Übungen, noch nicht angebunden ---

const MY_PLAYLISTS = [
  { id: 1, title: "U14 Warmup Routine", count: 5, updated: "Vor 2 Tagen" },
  { id: 2, title: "CLA Defense Drills", count: 8, updated: "Letzte Woche" },
  { id: 3, title: "Shooting Mechanics", count: 12, updated: "Vor 3 Wochen" },
  { id: 4, title: "Athletik Zirkel", count: 6, updated: "Gestern" }
];

const FEATURED_CLINIC = {
  title: "The Art of Defense",
  subtitle: "CLA Constraints-Led Approach",
  coach: "Steve Lang",
  duration: "1h 15m"
};

const NEW_DRILLS = [
  { id: 1, title: "Big Man Rotational Ballhandling", category: "Ballhandling", level: "U16", duration: "2:00" },
  { id: 2, title: "Circle Path Shots", category: "Shooting", level: "Herren", duration: "0:56" },
  { id: 3, title: "1v1 Closeout Recovery", category: "Defense", level: "U14", duration: "1:12" }
];

function dayLabel(day: string, now: string) {
  if (day === now) return "Heute";
  if (day === addDays(now, 1)) return "Morgen";
  return formatDay(day, { weekday: "short", day: "numeric", month: "numeric" });
}

const LINK = "max-lg:min-h-11 pointer-coarse:min-h-11 max-lg:min-w-11 pointer-coarse:min-w-11 inline-flex items-center justify-end gap-1 text-sm font-semibold text-primary hover:text-navy";
const ROW = "flex min-h-11 items-center gap-4 px-4 py-3 hover:bg-ice";
const LIST = "divide-y divide-neutral/60 rounded-2xl border border-neutral/60 bg-white";

export default async function DashboardPage() {
  const [user, result] = await Promise.all([
    getCurrentUser().catch(() => null), // Ohne Datenbank bleibt die Seite stehen, die Pläne melden den Fehler
    getPracticePlans(),
  ]);
  const plans = result.success ? result.plans : [];
  const now = today();
  const upcoming = upcomingPlans(plans, now).slice(0, 4);

  return (
    <div className="page-container">
      <div className="mb-8 mt-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-navy">Coaches Hub</h1>
          <p className="text-base text-slate">
            Willkommen zurück{user && `, ${user.name.split(" ")[0]}`}. Bereit für die nächste Einheit?
          </p>
        </div>
        <Link href="/practice-plans/new" className="flex min-h-11 items-center gap-2 self-start rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white hover:bg-slate">
          <PlusCircle size={16} /> Neuen Trainingsplan
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-x-8 gap-y-10 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-navy">Nächste Einheiten</h2>
            <Link href="/practice-plans" className={LINK}>
              Alle <span className="sr-only">Trainingspläne</span>
            </Link>
          </div>

          {!result.success ? (
            <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm font-semibold text-red-800">
              {result.error}
            </p>
          ) : upcoming.length === 0 ? (
            <div className="rounded-2xl border border-neutral/60 bg-white p-6 text-center text-sm text-slate">
              Keine Einheiten geplant.{" "}
              <Link href="/practice-plans/new" className={LINK}>
                Trainingsplan anlegen
              </Link>
            </div>
          ) : (
            <ul className={LIST}>
              {upcoming.map((plan) => (
                <li key={plan.id}>
                  <Link href={`/practice-plans/${plan.id}`} className={`${ROW} group`}>
                    <span className="w-22 shrink-0 text-3xl font-bold tabular-nums text-navy">{plan.startTime}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-base font-bold text-navy group-hover:text-primary">{plan.title}</span>
                      <span className="block text-sm text-slate">
                        {dayLabel(plan.date, now)}
                        <span className="tabular-nums"> · {plan.minutes} Min</span>
                        {plan.team && ` · ${plan.team}`}
                      </span>
                      {plan.theme && <span className="block truncate text-sm text-slate">{plan.theme}</span>}
                      {plan.itemCount === 0 && (
                        <span className="mt-1 inline-block rounded-lg bg-cat-orange-light px-2 py-1 text-xs font-semibold text-navy">Übungen planen</span>
                      )}
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-navy">Letzte Trainingspläne</h2>
            <Link href="/practice-plans" className={LINK}>Alle</Link>
          </div>
          {plans.length === 0 ? (
            <p className="rounded-2xl border border-neutral/60 bg-white p-4 text-sm text-slate">
              {result.success ? "Noch keine Trainingspläne." : result.error}
            </p>
          ) : (
            <ul className={LIST}>
              {plans.slice(0, 3).map(plan => (
                <li key={plan.id}>
                  <Link href={`/practice-plans/${plan.id}`} className={`${ROW} group`}>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-base font-bold text-navy group-hover:text-primary">{plan.title}</span>
                      <span className="block text-sm text-slate">
                        {plan.team && `${plan.team} · `}
                        Geändert am {plan.updatedAt.toLocaleDateString("de-DE", { dateStyle: "medium", timeZone: "Europe/Berlin" })}
                      </span>
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Beispieldaten, noch nicht angebunden */}
        <section className="lg:col-span-2">
          <h2 className="mb-3 text-xl font-bold text-navy">Weiterlernen</h2>
          <div className="rounded-2xl border border-neutral/60 bg-white p-5">
            <p className="flex items-center gap-2 text-sm text-slate">
              <span className="font-semibold">Featured Masterclass</span>
              <Clock size={12} aria-hidden /> {FEATURED_CLINIC.duration}
            </p>
            <h3 className="mt-2 break-words text-xl font-bold text-navy">{FEATURED_CLINIC.title}</h3>
            <p className="mb-4 text-sm text-slate">{FEATURED_CLINIC.subtitle} mit {FEATURED_CLINIC.coach}</p>
            <button className="flex min-h-11 items-center gap-2 rounded-xl border border-primary px-5 text-sm font-semibold text-primary hover:bg-primary hover:text-white">
              <Play size={16} className="fill-current" /> Jetzt starten
            </button>
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-navy">Meine Playlisten</h2>
            <Link href="/playlists" className={LINK}>Alle <span className="sr-only">Playlists</span></Link>
          </div>
          <ul className={LIST}>
            {MY_PLAYLISTS.map(playlist => (
              <li key={playlist.id}>
                <Link href="#" className={`${ROW} group`}>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-base font-bold text-navy group-hover:text-primary">{playlist.title}</span>
                    <span className="block text-sm text-slate">
                      <span className="tabular-nums">{playlist.count}</span> Drills · Aktualisiert {playlist.updated}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="lg:col-span-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-navy">Neue Übungen in der Vault</h2>
            <Link href="/drills" className={LINK}>
              Alle <span className="sr-only">Drills</span>
            </Link>
          </div>
          <ul className={`${LIST} lg:grid lg:grid-cols-3 lg:divide-y-0`}>
            {NEW_DRILLS.map(drill => (
              <li key={drill.id} className={ROW}>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-slate">{drill.category} · {drill.level} · <span className="tabular-nums">{drill.duration}</span></span>
                  <span className="block break-words text-base font-bold text-navy">{drill.title}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
