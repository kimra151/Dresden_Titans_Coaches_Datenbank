"use client";

import { use } from "react";
import Link from "next/link";
import { Play, Lock, Globe, Users, Layers, FolderHeart } from "lucide-react";
import type { getUserPlaylists } from "@/lib/actions/playlists";

interface PlaylistGridProps {
  data: ReturnType<typeof getUserPlaylists>;
  /** Playlists anderer Coaches: zeigt den Namen des Besitzers */
  shared?: boolean;
}

const PLACEHOLDER_SVG = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect width='400' height='400' fill='%23f1f5f9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='system-ui' font-size='14' fill='%2394a3b8'%3EPlaylist%3C/text%3E%3C/svg%3E`;

export function PlaylistGrid({ data, shared = false }: PlaylistGridProps) {
  const result = use(data);

  if (!result.success) {
    return (
      <div className="py-20 text-center">
        <p className="text-slate-500">Fehler beim Laden der Playlists.</p>
      </div>
    );
  }

  const playlists = result.playlists;

  if (playlists.length === 0 && shared) {
    return <p className="text-slate-500 text-sm">Noch hat niemand eine Playlist mit dir geteilt.</p>;
  }

  if (playlists.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center bg-white rounded-3xl border border-slate-200">
        <FolderHeart size={48} className="text-slate-200 mb-4" />
        <p className="text-lg font-bold text-[#0B1F3A] mb-2">Noch keine Playlists</p>
        <p className="text-slate-500 text-sm mb-6 max-w-md">
          Erstelle deine erste Playlist, um Drills zu organisieren und für Trainingspläne vorzubereiten.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
      {playlists.map((playlist) => {
        // Nimm bis zu 3 Bilder aus den Drills der Playlist
        const images = playlist.drills
          .map((drill) => drill.posterImage)
          .filter((image) => image !== null)
          .slice(0, 3);

        // Fülle mit Placeholder auf wenn weniger als 3
        while (images.length < 3) images.push(PLACEHOLDER_SVG);

        return (
          <Link
            key={playlist.id}
            href={`/playlists/${playlist.id}`}
            className="group cursor-pointer block"
          >
            {/* Stacked Images */}
            <div className="relative aspect-square w-full mb-4">
              {/* Card 3 (Bottom) */}
              <div className="absolute top-4 inset-x-8 bottom-0 rounded-3xl bg-slate-200 overflow-hidden opacity-40 transform transition-all duration-500 group-hover:-translate-y-2 group-hover:scale-95 border border-slate-300">
                <img src={images[2]} alt="" className="w-full h-full object-cover" />
              </div>

              {/* Card 2 (Middle) */}
              <div className="absolute top-2 inset-x-4 bottom-2 rounded-3xl bg-slate-300 overflow-hidden opacity-70 transform transition-all duration-500 group-hover:-translate-y-1 group-hover:scale-[0.98] border border-slate-300 shadow-sm">
                <img src={images[1]} alt="" className="w-full h-full object-cover" />
              </div>

              {/* Card 1 (Top) */}
              <div className="absolute inset-x-0 top-0 bottom-4 rounded-3xl overflow-hidden bg-slate-900 border border-slate-200 shadow-[0_8px_20px_rgba(11,31,58,0.08)] transform transition-all duration-500 group-hover:shadow-[0_16px_30px_rgba(11,31,58,0.12)]">
                <img src={images[0]} alt={playlist.title} className="w-full h-full object-cover opacity-90 group-hover:scale-105 group-hover:opacity-100 transition-all duration-700" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F3A]/80 via-transparent to-transparent opacity-80" />

                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[#0B1F3A]/10">
                  <div className="w-14 h-14 bg-white/95 backdrop-blur-md rounded-full flex items-center justify-center text-[#1E5AA8] shadow-xl transform scale-90 group-hover:scale-100 transition-all duration-300">
                    <Play size={24} className="fill-[#1E5AA8] ml-1" />
                  </div>
                </div>

                <div className="absolute bottom-4 left-4 bg-black/40 backdrop-blur-md border border-white/20 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                  <Layers size={14} className="text-white" />
                  <span className="text-white text-[12px] font-bold">{playlist.count} Drills</span>
                </div>
              </div>
            </div>

            {/* Meta */}
            <div className="flex items-start justify-between px-2">
              <div>
                <h3 className="font-bold text-[18px] text-[#0B1F3A] leading-tight mb-1.5 group-hover:text-[#1E5AA8] transition-colors">
                  {playlist.title}
                </h3>
                <div className="flex items-center gap-3 text-[12px] font-medium text-slate-500">
                  <span className="flex items-center gap-1">
                    {playlist.visibility === 'PRIVATE' ? <Lock size={12} /> : playlist.visibility === 'TEAM' ? <Users size={12} /> : <Globe size={12} />} 
                    {playlist.visibility === 'PRIVATE' ? 'Privat' : playlist.visibility === 'TEAM' ? 'Team' : 'Öffentlich'}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-slate-300" />
                  <span>{formatDate(playlist.updatedAt)}</span>
                  {shared && (
                    <>
                      <span className="w-1 h-1 rounded-full bg-slate-300" />
                      <span>von {playlist.authorName}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function formatDate(date: Date | string) {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) return "Heute";
  if (days === 1) return "Gestern";
  if (days < 7) return `Vor ${days} Tagen`;
  if (days < 30) return `Vor ${Math.floor(days / 7)} Wochen`;
  return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}
