"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  X, Share2, Bookmark,
  Target, ListOrdered, CheckCircle2, Clock,
  Users, AlertTriangle, Layers, Heart
} from "lucide-react";
import type { Drill } from "@/lib/types/drill";
import { CATEGORY_LABELS, LEVEL_LABELS } from "@/lib/utils/labels";
import { CustomVideoPlayer } from "@/components/video/CustomVideoPlayer";
import { PlaylistSelector } from "@/components/playlists/PlaylistSelector";

type RightTab = "ablauf" | "keypoints" | "mistakes";

// Outside component for performance (prevents re-creation on every render)
const TABS_CONFIG = [
  { id: "ablauf" as RightTab, label: "Ablauf", icon: <ListOrdered size={15} />, activeClass: "text-[#1E5AA8]", hoverClass: "hover:text-[#0B1F3A]" },
  { id: "keypoints" as RightTab, label: "Punkte", icon: <CheckCircle2 size={15} />, activeClass: "text-[#1E5AA8]", hoverClass: "hover:text-[#0B1F3A]" },
  { id: "mistakes" as RightTab, label: "Fehler", icon: <AlertTriangle size={15} />, activeClass: "text-red-600", hoverClass: "hover:text-red-500" },
];

interface DrillDetailModalProps {
  drill: Drill;
}

export function DrillDetailModal({ drill }: DrillDetailModalProps) {
  const router = useRouter();
  const [activeRightTab, setActiveRightTab] = useState<RightTab>("ablauf");
  const [isFavorited, setIsFavorited] = useState(false);

  // Sicherer Close mit Fallback (verhindert ungewolltes Verlassen der Seite)
  const handleClose = useCallback(() => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/player-dev/drills"); // ← Pfad angepasst
    }
  }, [router]);

  const toggleFavorite = () => setIsFavorited((p) => !p);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [handleClose]);

  // Body Scroll sperren wenn Modal offen ist
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Fallback für verschiedene Datenstrukturen
  const hasMistakes = Boolean(drill.mistakeError);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div
        className="absolute inset-0 bg-[#0B1F3A]/80 animate-in fade-in duration-200"
        onClick={handleClose}
      />

      <div className="relative w-full max-w-6xl h-[85vh] max-h-[90vh] bg-[#F8FAFC] rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 border border-white/10">

        <header className="h-14 px-6 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 z-10">
          <span className="bg-[#EEF3F8] text-[#1E5AA8] px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-widest">
            {CATEGORY_LABELS[drill.category]}
          </span>
          <button
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 hover:text-[#0B1F3A] transition-colors"
            aria-label="Schließen"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">

          <div className="w-full lg:w-[55%] h-full flex flex-col bg-white border-r border-slate-200">
            <div className="px-6 pt-5 pb-4 shrink-0">
              <h1 className="text-[22px] font-montserrat font-bold text-[#0B1F3A] leading-tight">{drill.title}</h1>
            </div>

            <div className="relative flex-1 min-h-0 w-auto bg-black mx-6 rounded-2xl overflow-hidden mb-4 shadow-sm border border-slate-100">
              {drill.videoUrl ? (
                <CustomVideoPlayer videoUrl={drill.videoUrl} posterImage={drill.posterImage} />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-white relative">
                  {drill.posterImage && (
                    <Image
                      src={drill.posterImage}
                      alt={drill.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 55vw"
                      className="object-cover opacity-40"
                      unoptimized={drill.posterImage.startsWith("http")}
                    />
                  )}
                  <div className="relative z-10 flex flex-col items-center bg-black/40 p-4 rounded-xl backdrop-blur-sm">
                    <AlertTriangle size={28} className="mb-2 text-slate-300" />
                    <p className="text-sm text-slate-300 text-center">Kein Video hinterlegt</p>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-3 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#1E5AA8] flex items-center justify-center text-white font-bold text-[14px] shadow-sm">
                    {drill.author?.avatar || drill.author?.name?.charAt(0) || "?"}
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-[#0B1F3A] leading-none mb-1">{drill.author?.name}</p>
                    <p className="text-[12px] text-slate-400 leading-none">{drill.author?.role}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <ActionButton
                    onClick={toggleFavorite}
                    active={isFavorited}
                    activeClass="text-red-500 bg-red-50"
                    inactiveClass="text-slate-400 hover:bg-[#EEF3F8] hover:text-[#1E5AA8]"
                    ariaLabel={isFavorited ? "Entfernen" : "Favorit"}
                  >
                    <Heart size={18} className={isFavorited ? "fill-current" : ""} />
                  </ActionButton>
                  <ActionButton ariaLabel="Teilen" inactiveClass="text-slate-400 hover:bg-[#EEF3F8] hover:text-[#1E5AA8]">
                    <Share2 size={18} />
                  </ActionButton>
                  <ActionButton ariaLabel="Merken" inactiveClass="text-slate-400 hover:bg-[#EEF3F8] hover:text-[#1E5AA8]">
                    <Bookmark size={18} />
                  </ActionButton>

                  {/* ═══════════════════════════════════════════════
                      PLAYLIST SELECTOR – Hier ist die Magie!
                      ═══════════════════════════════════════════════ */}
                  <PlaylistSelector drillId={drill.id} />
                </div>
              </div>
            </div>

            <div className="px-6 pb-5 pt-2 shrink-0">
              <div className="flex flex-wrap gap-2.5 mb-4">
                <MetaBadge icon={<Clock size={14} />} text={drill.duration} />
                <MetaBadge icon={<Users size={14} />} text={drill.players} />
                <MetaBadge icon={<Layers size={14} />} text={LEVEL_LABELS[drill.level]} />
              </div>
              <div className="flex items-start gap-2 bg-[#EEF3F8]/50 p-4 rounded-xl border border-[#1E5AA8]/10">
                <Target size={16} className="text-[#1E5AA8] mt-0.5 shrink-0" />
                <p className="text-[13.5px] text-[#0B1F3A] font-medium leading-relaxed line-clamp-2">{drill.objective}</p>
              </div>
            </div>
          </div>

          <RightPanel activeTab={activeRightTab} onTabChange={setActiveRightTab} drill={drill} hasMistakes={hasMistakes} />
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// HELPER COMPONENTS
// ═══════════════════════════════════════════════════════════

function ActionButton({
  onClick,
  active,
  activeClass,
  inactiveClass,
  ariaLabel,
  children,
}: {
  onClick?: () => void;
  active?: boolean;
  activeClass?: string;
  inactiveClass?: string;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`p-2.5 rounded-xl transition-colors ${active ? activeClass : inactiveClass}`}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}

function MetaBadge({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg">
      <span className="text-[#1E5AA8]">{icon}</span>
      <span className="text-[12px] font-semibold text-[#0B1F3A]">{text}</span>
    </div>
  );
}

interface RightPanelProps {
  activeTab: RightTab;
  onTabChange: (t: RightTab) => void;
  drill: Drill;
  hasMistakes: boolean;
}

function RightPanel({ activeTab, onTabChange, drill, hasMistakes }: RightPanelProps) {
  // Fallback Daten für verschiedene Strukturen
  const mistakeError = drill.mistakeError;
  const mistakeFix = drill.mistakeFix;

  return (
    <div className="w-full lg:w-[45%] h-full bg-[#F8FAFC] flex flex-col">
      <div className="p-6 flex-1 flex flex-col h-full overflow-hidden">
        <div className="flex p-1 bg-slate-200/60 rounded-xl mb-6 shrink-0" role="tablist" aria-label="Detail-Ansichten">
          {TABS_CONFIG.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              id={`tab-${tab.id}`}
              className={`flex-1 py-2 text-[12px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                activeTab === tab.id ? `bg-white ${tab.activeClass} shadow-sm` : `text-slate-500 ${tab.hoverClass}`
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-hide pr-2">
          {activeTab === "ablauf" && (
            <div id="panel-ablauf" role="tabpanel" aria-labelledby="tab-ablauf" className="space-y-3 animate-in fade-in slide-in-from-right-2 duration-200">
              {(drill.execution ?? []).map((step, idx) => (
                <div key={idx} className="flex gap-3 items-start bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="w-7 h-7 rounded-full bg-[#EEF3F8] text-[#1E5AA8] flex items-center justify-center font-bold text-[13px] shrink-0">{idx + 1}</div>
                  <p className="text-[14px] text-slate-700 leading-relaxed mt-0.5">{step}</p>
                </div>
              ))}
            </div>
          )}
          {activeTab === "keypoints" && (
            <div id="panel-keypoints" role="tabpanel" aria-labelledby="tab-keypoints" className="space-y-3 animate-in fade-in slide-in-from-right-2 duration-200">
              {(drill.keyPoints ?? []).map((point, idx) => (
                <div key={idx} className="flex gap-3 items-start bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="bg-emerald-100 p-1 rounded-full shrink-0 mt-0.5"><CheckCircle2 size={14} className="text-emerald-600" /></div>
                  <span className="text-[14px] text-slate-700 font-medium leading-relaxed">{point}</span>
                </div>
              ))}
            </div>
          )}
          {activeTab === "mistakes" && hasMistakes && (
            <div id="panel-mistakes" role="tabpanel" aria-labelledby="tab-mistakes" className="animate-in fade-in slide-in-from-right-2 duration-200">
              <div className="bg-red-50/80 border border-red-100 rounded-xl p-4 flex gap-3 mb-4">
                <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5" />
                <p className="text-[13px] text-red-800 leading-relaxed font-medium">Korrigiere diese typischen Kompensationsbewegungen sofort, um falsche Muster zu vermeiden.</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Was passiert:</p>
                  <p className="text-[14px] text-[#0B1F3A] font-medium leading-snug">{mistakeError}</p>
                </div>
                {mistakeFix && (
                  <div className="p-4 bg-emerald-50/30">
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="w-2 h-2 rounded-full bg-emerald-500" />
                      <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Korrektur:</p>
                    </div>
                    <p className="text-[14px] text-slate-700 leading-relaxed">{mistakeFix}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}