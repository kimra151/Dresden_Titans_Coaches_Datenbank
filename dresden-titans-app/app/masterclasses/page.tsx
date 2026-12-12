"use client";

import { useState } from 'react';
import { 
  Search, Play, Bookmark, ChevronDown, 
  GraduationCap, Clock, Presentation, Sparkles, ArrowUpDown
} from 'lucide-react';

// --- MOCK DATA ---
const CONTINUE_WATCHING = [
  {
    id: 101,
    title: "Titans Spielkonzeption U13/U14",
    speaker: "Mattis",
    role: "Sportliche Leitung",
    progress: 65,
    duration: "1h 15m",
    timeLeft: "26m left",
    category: "Vereinskonzept",
    image: "https://images.unsplash.com/photo-1546519638-68e109498ffc?q=80&w=1200&auto=format&fit=crop"
  }
];

const CLINICS = [
  {
    id: 2,
    title: "CLA: Constraints-Led Approach in der Defense",
    description: "Praktische Beispiele, wie wir unsere Verteidigungs-Prinzipien durch gezielte Regelanpassungen im SSG lehren.",
    speaker: "Steve Lang",
    category: "Taktik & Coaching",
    duration: "1h 05m",
    image: "https://images.unsplash.com/photo-1519861531473-9200260768bf?q=80&w=800&auto=format&fit=crop"
  },
  {
    id: 3,
    title: "DBB Coach Clinic: Modernes Pick & Roll Spacing",
    description: "Aufzeichnung der DBB Fortbildung zum Thema Spacing-Konzepte gegen Hedge und Drop Coverages.",
    speaker: "Gast-Referent",
    category: "Taktik Extern",
    duration: "1h 30m",
    image: "https://images.unsplash.com/photo-1504450758481-7338eba7524a?q=80&w=800&auto=format&fit=crop"
  },
  {
    id: 4,
    title: "Athletik-Basics für den U14-Bereich",
    description: "Verletzungsprävention und Load-Management bei Doppelspieltagen und Turnieren wie dem Noah Berge Cup.",
    speaker: "Rene",
    category: "Athletik",
    duration: "55m",
    image: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=800&auto=format&fit=crop"
  },
  {
    id: 5,
    title: "Psychologie im Jugendbereich: Umgang mit Fehlern",
    description: "Wie wir Spielern helfen, einen gesunden Umgang mit Druck und Fehlern zu entwickeln.",
    speaker: "Dr. Anna Müller",
    category: "Mental",
    duration: "45m",
    image: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop"
  }
];

const CATEGORIES = ['All', 'Vereinskonzept', 'Taktik & Coaching', 'Athletik', 'Mental'];

export default function ClinicsPage() {
  const [activeTab, setActiveTab] = useState<'library' | 'bookmarks'>('library');
  const [activeCategory, setActiveCategory] = useState('All');

  return (
    <div className="max-w-[1280px] mx-auto pb-24 animate-in fade-in duration-500">
      
      {/* --- HEADER --- */}
      <div className="mb-8 pt-2">
        <div className="flex items-center gap-4 mb-3">
          <div className="w-14 h-14 rounded-2xl bg-navy text-white flex items-center justify-center shadow-lg shadow-navy/20">
            <GraduationCap size={26} strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="font-sans font-bold text-3xl text-navy tracking-tight">
              Masterclass & Clinics
            </h1>
            <p className="text-muted text-[14px] font-medium">
              Interne Clinics, Gast-Vorträge und methodische Deep-Dives für deine Weiterbildung.
            </p>
          </div>
        </div>
      </div>

      {/* --- CONTINUE WATCHING (Hero Style) --- */}
      {CONTINUE_WATCHING.length > 0 && activeTab === 'library' && (
        <div className="mb-12">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={18} className="text-primary" />
            <h2 className="text-[13px] font-bold text-muted uppercase tracking-widest">
              Continue Watching
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5">
            {CONTINUE_WATCHING.map(video => (
              <div key={video.id} className="group relative bg-white rounded-3xl border border-neutral/60 overflow-hidden shadow-sm hover:shadow-xl hover:border-primary/40 transition-all duration-300 cursor-pointer flex flex-col md:flex-row">
                
                {/* Thumbnail Section */}
                <div className="relative md:w-2/5 aspect-video md:aspect-auto overflow-hidden bg-navy">
                  <img src={video.image} alt={video.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/20 to-transparent" />
                  
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/40 group-hover:bg-primary group-hover:border-transparent transition-all transform group-hover:scale-110 shadow-xl">
                      <Play size={24} className="fill-white ml-1" />
                    </div>
                  </div>

                  <div className="absolute bottom-3 left-3 bg-black/50 backdrop-blur-md text-white text-[11px] font-bold px-2 py-1 rounded-md flex items-center gap-1.5">
                    <Clock size={12} /> {video.duration}
                  </div>
                </div>

                {/* Content Section */}
                <div className="flex flex-col justify-center p-6 md:p-8 flex-1">
                  <span className="text-[11px] font-bold text-primary uppercase tracking-widest mb-2">
                    {video.category}
                  </span>
                  <h3 className="text-xl md:text-2xl font-bold text-navy leading-tight mb-3 group-hover:text-primary transition-colors">
                    {video.title}
                  </h3>
                  
                  <div className="flex items-center gap-2 mb-6">
                    <div className="w-8 h-8 rounded-full bg-slate flex items-center justify-center text-[11px] font-bold text-white ring-2 ring-white">
                      {video.speaker.charAt(0)}
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-navy leading-none">{video.speaker}</p>
                      <p className="text-[11px] text-muted leading-none mt-0.5">{video.role}</p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full max-w-sm">
                    <div className="flex justify-between text-[11px] font-bold text-muted mb-1.5">
                      <span className="text-primary">{video.progress}% abgeschlossen</span>
                      <span>{video.timeLeft}</span>
                    </div>
                    <div className="w-full h-2 bg-ice rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${video.progress}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- SLEEK STICKY COMMAND CENTER --- */}
      <div className="sticky top-[72px] z-20 -mx-4 px-4 py-3 mb-10 bg-ice/80 backdrop-blur-xl border-b border-neutral/60">
        <div className="flex flex-col gap-4">
          
          {/* Tabs & Search Row */}
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="inline-flex p-1 bg-white border border-neutral/60 rounded-xl shadow-sm w-fit">
              <button 
                onClick={() => setActiveTab('library')}
                className={`px-5 py-2 rounded-lg text-[13px] font-bold transition-all ${
                  activeTab === 'library' ? 'bg-navy text-white shadow-sm' : 'text-muted hover:text-navy'
                }`}
              >
                Library
              </button>
              <button 
                onClick={() => setActiveTab('bookmarks')}
                className={`px-5 py-2 rounded-lg text-[13px] font-bold transition-all ${
                  activeTab === 'bookmarks' ? 'bg-navy text-white shadow-sm' : 'text-muted hover:text-navy'
                }`}
              >
                Bookmarks
              </button>
            </div>

            <div className="relative group flex-1 max-w-md md:ml-auto">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-primary transition-colors" />
              <input 
                type="text" 
                placeholder="Speaker, Topic, Clinic..." 
                className="w-full pl-12 pr-4 py-2.5 bg-white border border-neutral/60 rounded-xl text-[13px] focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-muted font-medium outline-none shadow-sm"
              />
            </div>
          </div>

          {/* Category Pills & Sort Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
              {CATEGORIES.map(cat => (
                <button 
                  key={cat} 
                  onClick={() => setActiveCategory(cat)} 
                  className={`shrink-0 px-4 py-1.5 rounded-full text-[12px] font-semibold transition-all duration-200 ${
                    activeCategory === cat 
                      ? 'bg-navy text-white shadow-sm' 
                      : 'bg-white text-slate hover:bg-ice hover:text-primary border border-neutral/60'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            
            <button className="hidden md:flex shrink-0 items-center gap-2 px-4 py-1.5 rounded-full text-[12px] font-semibold text-slate bg-white hover:bg-ice border border-neutral/60 transition-all ml-4">
              Sort by: Newest <ArrowUpDown size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* --- ALL CLINICS GRID --- */}
      <div className="flex items-end justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-navy flex items-center gap-2">
            Alle Fortbildungen
          </h2>
          <p className="text-[13px] text-muted mt-1">
            {CLINICS.length} Clinics verfügbar für das Titans Coaching-Team
          </p>
        </div>
        <div className="hidden md:flex items-center gap-1.5 text-[12px] font-medium text-muted">
          <Sparkles size={14} className="text-cat-amber" />
          <span>Updated weekly</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {CLINICS.map((clinic) => (
          <div key={clinic.id} className="group flex flex-col bg-white rounded-2xl overflow-hidden border border-neutral/60 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-primary/30 transition-all duration-300 cursor-pointer">
            
            {/* Premium Thumbnail */}
            <div className="relative aspect-video w-full overflow-hidden bg-navy">
              <img 
                src={clinic.image} 
                alt={clinic.title} 
                className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700"
              />
              {/* Deep Gradient for text readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/20 to-transparent" />
              
              {/* Hover Play Button */}
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
                <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center text-primary shadow-2xl transform scale-75 group-hover:scale-100 transition-all duration-300">
                  <Play size={22} className="fill-primary ml-0.5" />
                </div>
              </div>

              {/* Bookmark Icon (Always faintly visible, solid on hover) */}
              <button className="absolute top-3 right-3 w-8 h-8 bg-black/30 backdrop-blur-md rounded-full flex items-center justify-center text-white hover:bg-white hover:text-primary transition-all opacity-80 group-hover:opacity-100 shadow-sm">
                <Bookmark size={14} />
              </button>

              {/* Duration Badge */}
              <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1.5 shadow-sm">
                <Clock size={10} /> {clinic.duration}
              </div>
            </div>

            {/* Clean Content Body */}
            <div className="p-5 flex flex-col flex-1">
              {/* Category as clean text (Medium/Masterclass style) */}
              <span className="text-[10px] font-bold text-primary uppercase tracking-widest mb-2">
                {clinic.category}
              </span>
              
              <h3 className="font-bold text-[15px] text-navy leading-snug mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                {clinic.title}
              </h3>
              
              <p className="text-[12px] text-muted leading-relaxed line-clamp-2 mb-5 flex-1">
                {clinic.description}
              </p>

              {/* Speaker Info (Footer) */}
              <div className="flex items-center gap-2.5 pt-4 border-t border-ice mt-auto">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-slate to-navy flex items-center justify-center text-[10px] font-bold text-white shrink-0 ring-2 ring-white">
                  {clinic.speaker.charAt(0)}
                </div>
                <span className="text-[12px] font-semibold text-slate">{clinic.speaker}</span>
              </div>
            </div>
            
          </div>
        ))}
      </div>
    </div>
  );
}