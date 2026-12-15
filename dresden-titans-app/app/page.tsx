import {
  Calendar, Play, FileText,
  AlertCircle, ListVideo,
  ArrowRight, PlusCircle, PlayCircle, Eye, ChevronRight, Clock
} from 'lucide-react';
import Link from 'next/link';
import { getPracticePlans } from '@/lib/actions/practice-plans';
import { getCurrentUser } from '@/lib/auth';
import { addDays, formatDay, today, upcomingPlans } from '@/lib/training-plan';

// --- Beispieldaten für Playlisten, Masterclass und neue Übungen, noch nicht angebunden ---

const MY_PLAYLISTS = [
  { id: 1, title: "U14 Warmup Routine", count: 5, updated: "Vor 2 Tagen", image: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=400&auto=format&fit=crop" },
  { id: 2, title: "CLA Defense Drills", count: 8, updated: "Letzte Woche", image: "https://images.unsplash.com/photo-1546519638-68e109498ffc?q=80&w=400&auto=format&fit=crop" },
  { id: 3, title: "Shooting Mechanics", count: 12, updated: "Vor 3 Wochen", image: "https://images.unsplash.com/photo-1518605370434-0100d9f22f63?q=80&w=400&auto=format&fit=crop" },
  { id: 4, title: "Athletik Zirkel", count: 6, updated: "Gestern", image: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=400&auto=format&fit=crop" }
];

const FEATURED_CLINIC = {
  title: "The Art of Defense",
  subtitle: "CLA Constraints-Led Approach",
  coach: "Steve Lang",
  duration: "1h 15m",
  image: "https://images.unsplash.com/photo-1519861531473-9200260768bf?q=80&w=1600&auto=format&fit=crop"
};

const NEW_DRILLS = [
  { id: 1, title: "Big Man Rotational Ballhandling", category: "Ballhandling", level: "U16", duration: "2:00", image: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=600&auto=format&fit=crop" },
  { id: 2, title: "Circle Path Shots", category: "Shooting", level: "Herren", duration: "0:56", image: "https://images.unsplash.com/photo-1518605370434-0100d9f22f63?q=80&w=600&auto=format&fit=crop" },
  { id: 3, title: "1v1 Closeout Recovery", category: "Defense", level: "U14", duration: "1:12", image: "https://images.unsplash.com/photo-1521412644187-c49fa049e84d?q=80&w=600&auto=format&fit=crop" }
];

function dayLabel(day: string, now: string) {
  if (day === now) return "Heute";
  if (day === addDays(now, 1)) return "Morgen";
  return formatDay(day, { weekday: "short", day: "numeric", month: "numeric" });
}

export default async function DashboardPage() {
  const [user, result] = await Promise.all([
    getCurrentUser().catch(() => null), // Ohne Datenbank bleibt die Seite stehen, die Pläne melden den Fehler
    getPracticePlans(),
  ]);
  const plans = result.success ? result.plans : [];
  const now = today();
  const upcoming = upcomingPlans(plans, now).slice(0, 4);

  return (
    <div className="max-w-[1400px] mx-auto pb-24 animate-in fade-in duration-500">
      
      {/* --- HEADER --- */}
      <div className="mb-8 mt-2 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-sans font-bold text-3xl text-navy tracking-tight mb-2">
            Coaches Hub
          </h1>
          <p className="text-muted text-[14px] font-medium">
            Willkommen zurück{user && `, ${user.name.split(" ")[0]}`}. Bereit für die nächste Einheit?
          </p>
        </div>
        <Link href="/practice-plans/new" className="flex items-center gap-2 px-5 py-3 bg-navy hover:bg-slate text-white rounded-xl font-bold text-[13px] transition-all shadow-lg shadow-navy/20 active:scale-95">
          <PlusCircle size={16} /> Neuen Trainingsplan
        </Link>
      </div>

      {/* --- 1. TRAININGSREIHE (4 Kacheln nebeneinander) --- */}
      <section className="mb-12">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[13px] font-bold text-muted uppercase tracking-widest flex items-center gap-2">
            <Calendar size={16} /> Nächste Einheiten
          </h2>
          <Link href="/practice-plans" className="text-[12px] font-bold text-primary hover:text-navy flex items-center gap-1 transition-colors">
            Zu den Trainingsplänen <ChevronRight size={14} />
          </Link>
        </div>

        {!result.success ? (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm font-semibold text-red-800">
            {result.error}
          </p>
        ) : upcoming.length === 0 ? (
          <div className="rounded-2xl border border-neutral/60 bg-white p-6 text-center text-sm text-slate">
            Keine Einheiten geplant.{" "}
            <Link href="/practice-plans/new" className="font-bold text-primary hover:text-navy transition-colors">
              Trainingsplan anlegen
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {upcoming.map((plan) => {
              const isEmpty = plan.itemCount === 0;

              return (
                <div
                  key={plan.id}
                  className={`group bg-white p-5 rounded-2xl border shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col ${
                    isEmpty ? 'border-primary/40 shadow-[0_8px_24px_rgba(48,117,165,0.08)]' : 'border-neutral/60 hover:border-primary/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div>
                      <p className={`text-[11px] font-bold uppercase tracking-widest ${isEmpty ? 'text-primary' : 'text-muted'}`}>
                        {dayLabel(plan.date, now)}
                      </p>
                      <p className="text-[24px] text-navy font-bold leading-none mt-1">{plan.startTime}</p>
                    </div>
                    {plan.team && (
                      <span className={`min-w-0 break-words text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md bg-ice ${isEmpty ? 'text-primary' : 'text-muted'}`}>
                        {plan.team}
                      </span>
                    )}
                  </div>

                  <h3 className="break-words font-bold text-[15px] text-navy mb-1.5 group-hover:text-primary transition-colors">{plan.title}</h3>
                  <p className="text-[12px] text-muted mb-5 line-clamp-1">{plan.theme}</p>

                  <div className="mt-auto">
                    <Link
                      href={`/practice-plans/${plan.id}`}
                      className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-[13px] font-bold transition-all active:scale-95 ${
                        isEmpty ? 'bg-primary hover:bg-navy text-white' : 'border border-primary text-primary hover:bg-primary hover:text-white'
                      }`}
                    >
                      {isEmpty ? <><AlertCircle size={14} /> Übungen planen</> : <><Eye size={14} /> Plan ansehen</>}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* --- 2. FEATURED & LETZTE PLÄNE --- */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 mb-10">
        <div className="xl:col-span-8">
          <div className="flex items-center gap-2 mb-4">
            <PlayCircle size={16} className="text-muted" />
            <h2 className="text-[13px] font-bold text-muted uppercase tracking-widest">
              Weiterlernen
            </h2>
          </div>
          
          <div className="relative h-[300px] md:h-[360px] rounded-3xl overflow-hidden group cursor-pointer shadow-xl shadow-navy/20">
            <img src={FEATURED_CLINIC.image} alt={FEATURED_CLINIC.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/80 to-navy/20" />
            
            <div className="absolute inset-0 flex flex-col justify-end p-8">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-3 py-1 bg-cyan/20 backdrop-blur-md text-cyan text-[11px] font-bold uppercase tracking-widest rounded-full border border-cyan/30">
                  Featured Masterclass
                </span>
                <span className="flex items-center gap-1.5 text-white/80 text-[12px] font-medium">
                  <Clock size={12} /> {FEATURED_CLINIC.duration}
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight mb-2 max-w-2xl leading-tight">
                {FEATURED_CLINIC.title}
              </h2>
              <p className="text-white/70 text-[14px] mb-6 max-w-xl">{FEATURED_CLINIC.subtitle} mit {FEATURED_CLINIC.coach}</p>
              
              <button className="flex items-center gap-2 w-fit px-6 py-3 bg-white text-navy font-bold text-[13px] rounded-xl hover:bg-cyan hover:text-white transition-all active:scale-95">
                <Play size={16} className="fill-current" /> Jetzt starten
              </button>
            </div>
          </div>
        </div>

        <div className="xl:col-span-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[13px] font-bold text-muted uppercase tracking-widest flex items-center gap-2">
              <ListVideo size={16} /> Letzte Trainingspläne
            </h2>
            <Link href="/practice-plans" className="text-[12px] font-bold text-primary hover:text-navy transition-colors">
              Alle
            </Link>
          </div>
          
          <div className="bg-white rounded-2xl border border-neutral/60 shadow-sm p-4 space-y-1">
            {plans.length === 0 && (
              <p className="p-3 text-sm text-slate">{result.success ? "Noch keine Trainingspläne." : result.error}</p>
            )}
            {plans.slice(0, 3).map(plan => (
              <Link href={`/practice-plans/${plan.id}`} key={plan.id} className="group flex items-center justify-between p-3 rounded-xl hover:bg-ice transition-colors">
                <div className="flex min-w-0 items-center gap-4">
                  <div className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center ${plan.itemCount === 0 ? 'bg-cat-orange-light text-cat-orange' : 'bg-ice text-primary'}`}>
                    <FileText size={16} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="break-words font-bold text-[14px] text-navy group-hover:text-primary transition-colors">{plan.title}</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      {plan.team && <span className="text-[10px] font-bold uppercase tracking-wider text-muted bg-ice px-1.5 py-0.5 rounded">{plan.team}</span>}
                      <span className="text-[11px] text-muted">
                        Geändert am {plan.updatedAt.toLocaleDateString("de-DE", { dateStyle: "medium", timeZone: "Europe/Berlin" })}
                      </span>
                    </div>
                  </div>
                </div>
                <ArrowRight size={18} className="shrink-0 text-neutral group-hover:text-primary transition-colors opacity-0 group-hover:opacity-100 mr-2" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* --- 3. MEINE PLAYLISTEN --- */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[13px] font-bold text-muted uppercase tracking-widest flex items-center gap-2">
            <ListVideo size={16} /> Meine Playlisten
          </h2>
          <Link href="/playlists" className="text-[12px] font-bold text-primary hover:text-navy transition-colors">
            Alle ansehen
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {MY_PLAYLISTS.map(playlist => (
            <Link href="#" key={playlist.id} className="group bg-white rounded-2xl border border-neutral/60 shadow-sm overflow-hidden hover:shadow-md hover:border-primary/30 hover:-translate-y-0.5 transition-all duration-300">
              <div className="relative h-24 overflow-hidden bg-navy">
                <img src={playlist.image} alt={playlist.title} className="w-full h-full object-cover opacity-80 group-hover:scale-110 group-hover:opacity-100 transition-all duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-navy/90 to-transparent" />
                <div className="absolute bottom-2 left-3 flex items-center gap-1.5 text-white text-[11px] font-bold drop-shadow">
                  <Play size={12} className="fill-white" /> {playlist.count} Drills
                </div>
              </div>
              <div className="p-3">
                <h3 className="font-bold text-[14px] text-navy group-hover:text-primary transition-colors line-clamp-1">{playlist.title}</h3>
                <p className="text-[11px] text-muted mt-0.5">Aktualisiert {playlist.updated}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* --- 4. NEUE DRILLS FEED --- */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[13px] font-bold text-muted uppercase tracking-widest">
            Neue Übungen in der Vault
          </h3>
          <Link href="/drills" className="text-[12px] font-bold text-primary hover:text-navy flex items-center gap-1 transition-colors">
            Zur Datenbank <ChevronRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {NEW_DRILLS.map(drill => (
            <div key={drill.id} className="group flex items-center gap-4 bg-white p-3 rounded-xl border border-neutral/60 shadow-sm hover:border-primary/30 transition-all cursor-pointer">
              <div className="relative w-28 h-16 rounded-lg overflow-hidden shrink-0 bg-navy">
                <img src={drill.image} alt={drill.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-all"/>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Play size={16} className="fill-white text-white drop-shadow" />
                </div>
                <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] font-bold px-1 rounded">{drill.duration}</span>
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className="text-[10px] font-bold text-primary uppercase tracking-wider mb-0.5">{drill.category} · {drill.level}</span>
                <h4 className="text-[13px] font-bold text-navy leading-tight line-clamp-2 group-hover:text-primary transition-colors">{drill.title}</h4>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}