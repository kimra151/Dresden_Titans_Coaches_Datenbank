"use client";

import { useState } from 'react';
import { 
  Library, FileText, ExternalLink, Play, BookOpen, 
  GraduationCap, ArrowRight, BookMarked, DownloadCloud, Users, ShieldAlert,
  SearchX, Sparkles, Clock, Tag
} from 'lucide-react';

// --- MOCK DATA ---
// Wir nutzen jetzt direkt die Tailwind v4 Klassen (z.B. bg-cat-orange-light)
const INTERNAL_TOOLS = [
  { id: 1, title: "Practice Plan", subtitle: "90-Min Template", icon: FileText, colorClass: "text-primary", bgClass: "bg-ice", hoverBorder: "hover:border-primary/40", action: "Download" },
  { id: 2, title: "Vereins-Playbook", subtitle: "Notion Hub", icon: ExternalLink, colorClass: "text-cat-orange", bgClass: "bg-cat-orange-light", hoverBorder: "hover:border-cat-orange/40", action: "Open" },
  { id: 3, title: "DBB Regelwerk", subtitle: "Jugend 2026", icon: BookMarked, colorClass: "text-cat-emerald", bgClass: "bg-cat-emerald-light", hoverBorder: "hover:border-cat-emerald/40", action: "Download" },
  { id: 4, title: "Orga & Teams", subtitle: "Fahrgemeinschaften", icon: Users, colorClass: "text-cat-purple", bgClass: "bg-cat-purple-light", hoverBorder: "hover:border-cat-purple/40", action: "View" },
];

const CURATED_VIDEOS = [
  { id: 1, title: "Transition Offense into 5 Out Spacing", coach: "Brad Underwood", duration: "4:12", category: "Coaching", image: "https://images.unsplash.com/photo-1504450758481-7338eba7524a?q=80&w=800&auto=format&fit=crop", featured: true },
  { id: 2, title: "Bob McKillop: 5 Out Motion Offense", coach: "Half Court Hoops", duration: "6:45", category: "Coaching", image: "https://images.unsplash.com/photo-1519861531473-9200260768bf?q=80&w=800&auto=format&fit=crop", featured: false },
  { id: 3, title: "Developing the Pick & Roll Read", coach: "Skill Coach", duration: "3:20", category: "Skill Acquisition", image: "https://images.unsplash.com/photo-1546519638-68e109498ffc?q=80&w=800&auto=format&fit=crop", featured: false },
  { id: 4, title: "CLA in Youth Basketball", coach: "Film Room", duration: "5:30", category: "Skill Acquisition", image: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?q=80&w=800&auto=format&fit=crop", featured: false }
];

const RESEARCH_PAPERS = [
  { id: 1, title: "Constraints-Led Approach in Youth Basketball", journal: "Journal of Motor Learning · 2025", summary: "Wie Trainer durch das Verändern von Constraints implizites Lernen bei Spielern fördern.", category: "Skill Acquisition", level: "High Yield" },
  { id: 2, title: "Spaced Repetition im Playbook-Training", journal: "Sports Psychology Review · 2024", summary: "Der Einsatz von systematischen Wiederholungen zur taktischen Ausbildung.", category: "Mental", level: "Moderate" },
  { id: 3, title: "Load Management in U14 Tournaments", journal: "Athletic Performance · 2025", summary: "Prävention von Verletzungen durch optimale Pausensteuerung bei Doppelspieltagen.", category: "S&C", level: "High Yield" }
];

const RECOMMENDED_BOOKS = [
  { id: 1, author: "Rob Gray", title: "How We Learn to Move", description: "The definitive introduction to how humans learn movement.", category: "Skill Acquisition" },
  { id: 2, author: "Doug Lemov", title: "The Coach's Guide to Teaching", description: "Translates pedagogical frameworks from the classroom to the sports field.", category: "Coaching" }
];

const FILTERS = ['All', 'Skill Acquisition', 'Coaching', 'S&C', 'Mental', 'Cross-Sport'];

export default function ResourcesPage() {
  const [activeFilter, setActiveFilter] = useState('All');

  const filteredVideos = CURATED_VIDEOS.filter(v => activeFilter === 'All' || v.category === activeFilter);
  const filteredPapers = RESEARCH_PAPERS.filter(p => activeFilter === 'All' || p.category === activeFilter);
  const filteredBooks = RECOMMENDED_BOOKS.filter(b => activeFilter === 'All' || b.category === activeFilter);

  const hasAnyResults = filteredVideos.length > 0 || filteredPapers.length > 0 || filteredBooks.length > 0;

  return (
    <div className="max-w-[1280px] mx-auto pb-24 animate-in fade-in duration-500">
      
      {/* --- HEADER --- */}
      <div className="mb-10 pt-2">
        <div className="flex items-center gap-4 mb-3">
          <div className="w-14 h-14 rounded-2xl bg-navy text-white flex items-center justify-center shadow-lg shadow-navy/20">
            <Library size={26} strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="font-sans font-bold text-3xl text-navy tracking-tight">
              Resources Hub
            </h1>
            <p className="text-muted text-[14px] font-medium">
              Curated knowledge, templates, and film to sharpen your coaching edge.
            </p>
          </div>
        </div>
      </div>

      {/* --- 1. QUICK ACCESS TOOLS --- */}
      <div className="mb-14">
        <div className="flex items-center gap-2 mb-4">
          <ShieldAlert size={18} className="text-muted" />
          <h2 className="text-[13px] font-bold text-muted uppercase tracking-widest">
            Internal Quick Access
          </h2>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {INTERNAL_TOOLS.map((tool) => (
            <button 
              key={tool.id} 
              className={`group bg-white p-5 rounded-2xl border border-neutral/60 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col items-start text-left ${tool.hoverBorder}`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 transition-transform group-hover:scale-110 ${tool.bgClass} ${tool.colorClass}`}>
                <tool.icon size={20} strokeWidth={2} />
              </div>
              <h3 className="text-[15px] font-bold text-navy leading-tight">{tool.title}</h3>
              <p className="text-[12px] text-muted mt-0.5 mb-3">{tool.subtitle}</p>
              <div className="mt-auto flex items-center gap-1.5 text-[11px] font-bold text-muted group-hover:text-slate transition-colors">
                <DownloadCloud size={12} /> 
                <span>{tool.action}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* --- STICKY FILTER BAR --- */}
      <div className="sticky top-[72px] z-20 -mx-4 px-4 py-3 mb-8 bg-ice/80 backdrop-blur-lg border-b border-neutral/60">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
            {FILTERS.map(filter => (
              <button 
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`shrink-0 px-4 py-2 rounded-full text-[13px] font-semibold transition-all duration-200 ${
                  activeFilter === filter 
                    ? 'bg-navy text-white shadow-sm' 
                    : 'text-slate hover:bg-ice hover:text-primary'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
          <div className="hidden md:flex items-center gap-1.5 text-[12px] font-medium text-muted">
            <Sparkles size={14} className="text-cat-amber" />
            <span>Curated for Titans Coaches</span>
          </div>
        </div>
      </div>

      {/* --- EMPTY STATE --- */}
      {!hasAnyResults && (
        <div className="flex flex-col items-center justify-center py-24 bg-white border border-dashed border-neutral rounded-3xl text-center">
          <div className="w-16 h-16 bg-ice rounded-full flex items-center justify-center mb-4">
            <SearchX size={28} className="text-muted" />
          </div>
          <h3 className="text-lg font-bold text-navy mb-1">Nothing here yet</h3>
          <p className="text-muted text-[14px] max-w-sm mb-6">
            No resources match the "{activeFilter}" filter right now.
          </p>
          <button 
            onClick={() => setActiveFilter('All')}
            className="px-5 py-2.5 bg-navy text-white text-[13px] font-bold rounded-lg hover:bg-slate transition-colors"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* --- 2. CURATED FILM ROOM --- */}
      {filteredVideos.length > 0 && (
        <div className="mb-16">
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="text-xl font-bold text-navy mb-1 flex items-center gap-2">
                Film Room
              </h2>
              <p className="text-[14px] text-muted">Hand-picked videos with key coaching insights.</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredVideos.map(video => (
              <div 
                key={video.id} 
                className={`group relative bg-white rounded-2xl overflow-hidden border border-neutral/60 shadow-sm hover:shadow-xl hover:border-primary/40 transition-all duration-300 cursor-pointer ${
                  video.featured ? 'lg:col-span-2 lg:row-span-1' : ''
                }`}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-navy">
                  <img 
                    src={video.image} 
                    alt={video.title} 
                    className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/20 to-transparent" />
                  
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/40 group-hover:bg-primary group-hover:border-transparent transition-all transform group-hover:scale-110 shadow-xl">
                      <Play size={22} className="fill-white ml-1" />
                    </div>
                  </div>

                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <span className="px-2 py-1 text-[10px] font-bold bg-black/50 backdrop-blur-md text-white rounded-md flex items-center gap-1">
                      <Clock size={10} /> {video.duration}
                    </span>
                  </div>
                </div>
                
                <div className="p-5 bg-white">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[11px] font-bold text-primary uppercase tracking-wider flex items-center gap-1">
                      <Tag size={10} /> {video.category}
                    </span>
                  </div>
                  <h3 className={`font-bold text-navy leading-snug group-hover:text-primary transition-colors ${video.featured ? 'text-lg' : 'text-[15px]'}`}>
                    {video.title}
                  </h3>
                  <p className="text-[12px] text-muted mt-1.5 flex items-center gap-1.5">
                    <ExternalLink size={12} /> Source: {video.coach}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- 3. KNOWLEDGE BASE --- */}
      {(filteredPapers.length > 0 || filteredBooks.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          
          {/* Research Papers */}
          {filteredPapers.length > 0 && (
            <div className="lg:col-span-3 space-y-4">
              <h2 className="text-xl font-bold text-navy mb-3 flex items-center gap-2">
                <GraduationCap size={20} className="text-muted" />
                Research Papers
              </h2>
              <div className="space-y-3">
                {filteredPapers.map(paper => (
                  <div 
                    key={paper.id} 
                    className="bg-white p-5 rounded-2xl border border-neutral/60 hover:border-primary/30 hover:shadow-md transition-all group cursor-pointer"
                  >
                    <div className="flex justify-between items-start gap-4 mb-2.5">
                      <h3 className="text-[15px] font-bold text-navy leading-snug group-hover:text-primary transition-colors">
                        {paper.title}
                      </h3>
                      <span 
                        className={`shrink-0 text-[9px] font-bold px-2 py-1 rounded uppercase tracking-wider ${
                          paper.level === 'High Yield' 
                            ? 'bg-cat-orange-light text-cat-orange' 
                            : 'bg-ice text-muted'
                        }`}
                      >
                        {paper.level}
                      </span>
                    </div>
                    <p className="text-[13px] text-slate leading-relaxed mb-3 pl-4 border-l-2 border-neutral">
                      {paper.summary}
                    </p>
                    <div className="flex items-center justify-between pt-3 border-t border-ice">
                      <span className="text-[11px] font-semibold text-muted">{paper.journal}</span>
                      <button className="flex items-center gap-1.5 text-[12px] font-bold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                        Read Summary <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommended Books */}
          {filteredBooks.length > 0 && (
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-xl font-bold text-navy mb-3 flex items-center gap-2">
                <BookOpen size={20} className="text-muted" />
                Reading List
              </h2>
              <div className="space-y-3">
                {filteredBooks.map(book => (
                  <div 
                    key={book.id} 
                    className="bg-white rounded-2xl border border-neutral/60 p-4 hover:shadow-md hover:border-primary/30 transition-all cursor-pointer group flex gap-4"
                  >
                    <div className="w-16 h-24 rounded-md shrink-0 shadow-md relative overflow-hidden bg-navy flex items-center justify-center">
                       <div className="absolute inset-0 bg-gradient-to-tr from-navy to-slate opacity-80"></div>
                       <span className="text-white font-bold text-[10px] text-center p-1 z-10 uppercase tracking-wider">{book.author.split(' ')[0]}</span>
                    </div>
                    
                    <div className="flex flex-col justify-center">
                      <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-1">{book.author}</p>
                      <h3 className="text-[14px] font-bold text-navy leading-tight mb-1.5 group-hover:text-primary transition-colors">{book.title}</h3>
                      <p className="text-[12px] text-muted line-clamp-2 leading-relaxed">{book.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
        </div>
      )}
    </div>
  );
}