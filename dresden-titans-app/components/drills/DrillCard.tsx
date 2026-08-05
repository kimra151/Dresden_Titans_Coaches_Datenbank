import Link from "next/link";
import { Play, Clock } from "lucide-react";
import type { DrillListItem } from "@/lib/types/drill";
import { CATEGORY_LABELS, LEVEL_LABELS } from "@/lib/utils/labels";

interface DrillCardProps {
  drill: DrillListItem;
}

export function DrillCard({ drill }: DrillCardProps) {
  return (
    <Link
      href={`/player-dev/drills/${drill.id}`}
      className="group flex flex-col bg-white rounded-3xl overflow-hidden border border-slate-200/70 shadow-sm hover:shadow-[0_12px_24px_rgba(11,31,58,0.06)] hover:border-[#1E5AA8]/30 transition-all duration-300"
    >
      {/* Thumbnail */}
      <div className="relative aspect-video w-full overflow-hidden bg-slate-900 border-b border-slate-100">
        <img
          src={drill.posterImage || "/placeholder-drill.jpg"}
          alt={drill.title}
          className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700"
          loading="lazy"
        />

        {/* Play Overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[#0B1F3A]/10">
          <div className="w-14 h-14 bg-white/95 backdrop-blur-md rounded-full flex items-center justify-center text-[#1E5AA8] shadow-xl transform scale-90 group-hover:scale-100 transition-all duration-300">
            <Play size={24} className="fill-[#1E5AA8] ml-1" />
          </div>
        </div>

        {/* Duration Badge */}
        <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-lg border border-white/10 flex items-center gap-1.5 shadow-sm">
          <Clock size={12} /> {drill.duration}
        </div>
      </div>

      {/* Content */}
      <div className="p-6 flex flex-col flex-1">
        <p className="text-[10px] font-bold text-[#1E5AA8] uppercase tracking-widest mb-2 flex items-center gap-1.5">
          {CATEGORY_LABELS[drill.category]}
          <span className="w-1 h-1 rounded-full bg-slate-300" />
          {LEVEL_LABELS[drill.level]}
        </p>
        <h3 className="font-bold text-[17px] text-[#0B1F3A] leading-snug mb-2 group-hover:text-[#1E5AA8] transition-colors line-clamp-2">
          {drill.title}
        </h3>
        <div className="flex items-center gap-2 mt-auto pt-3 border-t border-slate-100">
          <div className="w-6 h-6 rounded-full bg-[#1E5AA8] flex items-center justify-center text-white text-[10px] font-bold">
            {drill.author.name.charAt(0)}
          </div>
          <span className="text-[12px] text-slate-500 font-medium">{drill.author.name}</span>
        </div>
      </div>
    </Link>
  );
}
