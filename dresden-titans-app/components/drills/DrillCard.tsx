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
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.06, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <Link
        href={`/player-dev/drills/${drill.id}`}
        className="group flex flex-col bg-[#13131A] rounded-2xl overflow-hidden border border-white/[0.06] hover:border-[#6366F1]/30 transition-all duration-500 hover:shadow-2xl hover:shadow-[#6366F1]/5 hover:-translate-y-1"
      >
        {/* Thumbnail */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0A0A0F]">
          <Image
            src={drill.posterImage || "/placeholder-drill.jpg"}
            alt={drill.title}
            fill
            className="object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700 ease-out"
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            priority={index < 3}
          />

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0F] via-transparent to-transparent opacity-60" />

          {/* Play Button */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
            <div className="w-14 h-14 bg-white/10 backdrop-blur-xl rounded-full flex items-center justify-center border border-white/20 shadow-2xl transform scale-75 group-hover:scale-100 transition-transform duration-300 ease-out">
              <Play size={22} className="fill-white text-white ml-1" />
            </div>
          </div>

          {/* Top Badges */}
          <div className="absolute top-3 left-3 flex gap-2">
            <span className="px-2.5 py-1 bg-black/50 backdrop-blur-md rounded-lg text-[10px] font-bold text-white/80 border border-white/10">
              {CATEGORY_LABELS[drill.category]}
            </span>
          </div>

          {/* Duration */}
          <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md text-white/90 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-white/10 flex items-center gap-1.5">
            <Clock size={11} />
            {drill.duration}
          </div>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col flex-1">
          <div className="flex items-center gap-2 mb-3">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                drill.level === "BEGINNER"
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  : drill.level === "INTERMEDIATE"
                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                  : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
              }`}
            >
              {LEVEL_LABELS[drill.level]}
            </span>
          </div>

          <h3 className="font-bold text-[16px] text-white/90 leading-snug mb-3 group-hover:text-[#818CF8] transition-colors duration-300 line-clamp-2">
            {drill.title}
          </h3>

          <div className="flex items-center justify-between mt-auto pt-3 border-t border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#6366F1] to-[#22D3EE] flex items-center justify-center text-white text-[11px] font-bold shadow-lg shadow-[#6366F1]/20">
                {drill.author.name.charAt(0)}
              </div>
              <span className="text-[12px] text-white/40 font-medium">{drill.author.name}</span>
            </div>
            <ArrowUpRight
              size={16}
              className="text-white/20 group-hover:text-[#6366F1] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300"
            />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}