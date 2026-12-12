import Image from "next/image";
import Link from "next/link";
import { Play, Clock, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import type { DrillListItem } from "@/lib/types/drill";
import { CATEGORY_LABELS, LEVEL_LABELS } from "@/lib/utils/labels";

interface DrillCardProps {
  drill: DrillListItem;
  index?: number;
}

export function DrillCard({ drill, index = 0 }: DrillCardProps) {
  return (
    <div
    
    >
      <Link
        href={`/drills/${drill.id}`}
        className="group flex flex-col bg-white rounded-2xl overflow-hidden border border-[#d2d1d2]/60 hover:border-[#3075a5]/40 transition-all duration-500 hover:shadow-lg hover:shadow-[#122657]/8 hover:-translate-y-1"
      >
        {/* Thumbnail */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f8fafc]">
          <Image
            src={drill.posterImage || "/placeholder-drill.jpg"}
            alt={drill.title}
            fill
            className="object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700 ease-out"
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            priority={index < 3}
          />

          {/* Gradient Overlay — dunkler für Light-Mode-Kontrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#122657]/70 via-transparent to-transparent opacity-70" />

          {/* Play Button */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
            <div className="w-14 h-14 bg-[#3075a5]/90 backdrop-blur-xl rounded-full flex items-center justify-center border border-white/30 shadow-2xl transform scale-75 group-hover:scale-100 transition-transform duration-300 ease-out">
              <Play size={22} className="fill-white text-white ml-1" />
            </div>
          </div>

          {/* Category Badge */}
          <div className="absolute top-3 left-3 flex gap-2">
            <span className="px-2.5 py-1 bg-[#122657]/70 backdrop-blur-md rounded-lg text-[10px] font-bold text-white border border-white/10">
              {CATEGORY_LABELS[drill.category]}
            </span>
          </div>

          {/* Duration Badge */}
          <div className="absolute bottom-3 right-3 bg-[#122657]/70 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-lg border border-white/10 flex items-center gap-1.5">
            <Clock size={11} />
            {drill.duration}
          </div>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col flex-1">
          {/* Level Badge */}
          <div className="flex items-center gap-2 mb-3">
            <LevelBadge level={drill.level} />
          </div>

          {/* Title */}
          <h3
            className="font-bold text-[16px] text-[#122657] leading-snug mb-3 group-hover:text-[#3075a5] transition-colors duration-300 line-clamp-2"
            style={{ fontFamily: "Montserrat, sans-serif" }}
          >
            {drill.title}
          </h3>

          {/* Footer */}
          <div className="flex items-center justify-between mt-auto pt-3 border-t border-[#d2d1d2]/40">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#122657] to-[#3075a5] flex items-center justify-center text-white text-[11px] font-bold shadow-sm">
                {drill.author.name.charAt(0)}
              </div>
              <span className="text-[12px] text-[#838ba1] font-medium">
                {drill.author.name}
              </span>
            </div>
            <ArrowUpRight
              size={16}
              className="text-[#d2d1d2] group-hover:text-[#3075a5] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300"
            />
          </div>
        </div>
      </Link>
    </div>
  );
}

/* ===================================================================
   LEVEL BADGE — Farbcodiert nach Schwierigkeitsgrad
   =================================================================== */
function LevelBadge({ level }: { level: string }) {
  const styles = {
    BEGINNER: {
      bg: "bg-[#e6f4fa]",
      text: "text-[#3075a5]",
      border: "border-[#96daf5]",
    },
    INTERMEDIATE: {
      bg: "bg-[#fff7ed]",
      text: "text-[#c2410c]",
      border: "border-[#fed7aa]",
    },
    ADVANCED: {
      bg: "bg-[#fef2f2]",
      text: "text-[#dc2626]",
      border: "border-[#fecaca]",
    },
  };

  const s = styles[level as keyof typeof styles] || styles.BEGINNER;

  return (
    <span
      className={`px-2.5 py-1 ${s.bg} ${s.text} text-[10px] font-bold rounded-lg border ${s.border}`}
    >
      {LEVEL_LABELS[level as keyof typeof LEVEL_LABELS]}
    </span>
  );
}