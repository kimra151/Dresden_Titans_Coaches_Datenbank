"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Play, Clock, Trash2, GripVertical,
  Lock, Globe, Users, AlertTriangle
} from "lucide-react";
import { removeDrillFromPlaylist, deletePlaylist } from "@/lib/actions/playlists";
import { CATEGORY_LABELS, LEVEL_LABELS } from "@/lib/utils/labels";
import type { Visibility } from "@prisma/client";

interface PlaylistDetailViewProps {
  playlist: {
    id: string;
    title: string;
    description: string | null;
    visibility: Visibility;
    drills: Array<{
      id: string;
      title: string;
      category: keyof typeof CATEGORY_LABELS;
      duration: string;
      posterImage: string | null;
      author: { name: string; avatar: string | null };
    }>;
  };
}

export function PlaylistDetailView({ playlist }: PlaylistDetailViewProps) {
  const router = useRouter();
  const [drills, setDrills] = useState(playlist.drills);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleRemoveDrill = async (drillId: string) => {
    const result = await removeDrillFromPlaylist(playlist.id, drillId);
    if (result.success) {
      setDrills((prev) => prev.filter((d) => d.id !== drillId));
    }
  };

  const handleDeletePlaylist = async () => {
    if (!confirm("Playlist wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.")) return;
    setIsDeleting(true);
    const result = await deletePlaylist(playlist.id);
    if (result.success) {
      router.push("/player-dev/playlists");
    } else {
      setIsDeleting(false);
    }
  };

  const totalDuration = drills.reduce((acc, d) => {
    const mins = parseInt(d.duration);
    return acc + (isNaN(mins) ? 0 : mins);
  }, 0);

  return (
    <div className="max-w-[1400px] mx-auto pb-16 px-4 sm:px-6 animate-in fade-in duration-500">

      {/* Back Link */}
      <Link
        href="/player-dev/playlists"
        className="inline-flex items-center gap-2 text-[13px] font-semibold text-slate-500 hover:text-[#1E5AA8] transition-colors mb-6 mt-2"
      >
        <ArrowLeft size={16} /> Zurück zu Playlists
      </Link>

      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="font-montserrat font-bold text-3xl text-[#0B1F3A] uppercase tracking-tight">
              {playlist.title}
            </h1>
            <span className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 rounded-lg text-[11px] font-bold text-slate-500">
              {playlist.visibility === 'PRIVATE' ? <Lock size={10} /> : playlist.visibility === 'TEAM' ? <Users size={10} /> : <Globe size={10} />}
              {playlist.visibility === 'PRIVATE' ? 'Privat' : playlist.visibility === 'TEAM' ? 'Team' : 'Öffentlich'}
            </span>
          </div>
          {playlist.description && (
            <p className="text-slate-500 text-[15px] max-w-2xl leading-relaxed">
              {playlist.description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-4 py-2 bg-[#EEF3F8] rounded-xl text-[13px] font-bold text-[#1E5AA8]">
            {drills.length} {drills.length === 1 ? "Drill" : "Drills"}
          </div>
          <div className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[13px] font-bold text-slate-600 flex items-center gap-1.5">
            <Clock size={14} /> ~{totalDuration} Min
          </div>
          <button
            onClick={handleDeletePlaylist}
            disabled={isDeleting}
            className="px-4 py-2 bg-red-50 border border-red-200 text-red-600 rounded-xl text-[13px] font-bold hover:bg-red-100 transition-colors flex items-center gap-1.5"
          >
            <Trash2 size={14} /> Löschen
          </button>
        </div>
      </div>

      {/* Drills List */}
      {drills.length === 0 ? (
        <div className="py-20 flex flex-col items-center justify-center text-center bg-white rounded-3xl border border-slate-200">
          <AlertTriangle size={40} className="text-slate-300 mb-4" />
          <p className="text-lg font-bold text-[#0B1F3A] mb-2">Playlist ist leer</p>
          <p className="text-slate-500 text-sm mb-6 max-w-md">
            Füge Drills aus der Library hinzu, um deine Playlist zu füllen.
          </p>
          <Link
            href="/player-dev/drills"
            className="px-6 py-2.5 bg-[#1E5AA8] text-white font-bold rounded-xl hover:bg-[#0B1F3A] transition-all"
          >
            Zur Drill Library
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {drills.map((drill, idx) => (
            <div
              key={drill.id}
              className="group flex items-center gap-4 bg-white rounded-2xl border border-slate-200/80 p-3 hover:border-[#1E5AA8]/30 hover:shadow-sm transition-all"
            >
              {/* Order Number */}
              <div className="w-8 h-8 rounded-lg bg-[#EEF3F8] text-[#1E5AA8] flex items-center justify-center font-bold text-[13px] shrink-0">
                {idx + 1}
              </div>

              {/* Thumbnail */}
              <Link href={`/player-dev/drills/${drill.id}`} className="shrink-0">
                <div className="relative w-24 h-16 rounded-xl overflow-hidden bg-slate-900">
                  <img
                    src={drill.posterImage || PLACEHOLDER}
                    alt={drill.title}
                    className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                  />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play size={14} className="text-white drop-shadow-md" />
                  </div>
                </div>
              </Link>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold text-[#1E5AA8] uppercase tracking-widest">
                    {CATEGORY_LABELS[drill.category]}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-slate-300" />
                </div>
                <Link href={`/player-dev/drills/${drill.id}`}>
                  <h3 className="font-bold text-[15px] text-[#0B1F3A] truncate group-hover:text-[#1E5AA8] transition-colors">
                    {drill.title}
                  </h3>
                </Link>
                <div className="flex items-center gap-3 mt-1 text-[11px] font-medium text-slate-400">
                  <span className="flex items-center gap-1"><Clock size={10} /> {drill.duration}</span>
                  <span className="flex items-center gap-1">
                    <div className="w-4 h-4 rounded-full bg-[#1E5AA8] flex items-center justify-center text-white text-[8px] font-bold">
                      {drill.author.name.charAt(0)}
                    </div>
                    {drill.author.name}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => handleRemoveDrill(drill.id)}
                  className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                  title="Aus Playlist entfernen"
                >
                  <Trash2 size={16} />
                </button>
                <div className="p-2 rounded-xl text-slate-300 cursor-grab">
                  <GripVertical size={16} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const PLACEHOLDER = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300'%3E%3Crect width='400' height='300' fill='%23f1f5f9'/%3E%3C/svg%3E`;
