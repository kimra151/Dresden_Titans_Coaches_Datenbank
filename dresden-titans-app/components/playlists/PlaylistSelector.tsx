"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Plus, Check, FolderHeart, Loader2,
  X, Lock, Globe, Users
} from "lucide-react";
import {
  getUserPlaylists,
  addDrillToPlaylist,
  removeDrillFromPlaylist,
} from "@/lib/actions/playlists";
import { CreatePlaylistModal } from "./CreatePlaylistModal";
import type { Visibility } from "@prisma/client";

interface PlaylistItem {
  id: string;
  title: string;
  visibility: Visibility;
  count: number;
}

interface PlaylistSelectorProps {
  drillId: string;
}

export function PlaylistSelector({ drillId }: PlaylistSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [playlists, setPlaylists] = useState<PlaylistItem[]>([]);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Playlists laden wenn Dropdown geöffnet wird
  const loadPlaylists = useCallback(async () => {
    setIsLoading(true);
    const result = await getUserPlaylists();
    if (result.success) {
      setPlaylists(result.playlists);
      // Prüfen welche Playlists den Drill bereits enthalten
      const map: Record<string, boolean> = {};
      result.playlists.forEach((p) => {
        map[p.id] = p.drills?.some((d: any) => d.id === drillId) ?? false;
      });
      setCheckedMap(map);
    }
    setIsLoading(false);
  }, [drillId]);

  useEffect(() => {
    if (isOpen) loadPlaylists();
  }, [isOpen, loadPlaylists]);

  // Klick-outside schließt Dropdown
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const togglePlaylist = async (playlistId: string) => {
    const isAdding = !checkedMap[playlistId];
    setLoadingMap((prev) => ({ ...prev, [playlistId]: true }));

    const result = isAdding
      ? await addDrillToPlaylist(playlistId, drillId)
      : await removeDrillFromPlaylist(playlistId, drillId);

    if (result.success) {
      setCheckedMap((prev) => ({ ...prev, [playlistId]: isAdding }));
      // Count aktualisieren
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId
            ? { ...p, count: isAdding ? p.count + 1 : p.count - 1 }
            : p
        )
      );
    }

    setLoadingMap((prev) => ({ ...prev, [playlistId]: false }));
  };

  const handlePlaylistCreated = (newPlaylist: { id: string; title: string; visibility: Visibility }) => {
    setPlaylists((prev) => [
      { ...newPlaylist, count: 0 },
      ...prev,
    ]);
    setCheckedMap((prev) => ({ ...prev, [newPlaylist.id]: false }));
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-[13px] transition-all shadow-md ${
          isOpen
            ? "bg-[#0B1F3A] text-white shadow-[#0B1F3A]/20"
            : "bg-[#1E5AA8] hover:bg-[#0B1F3A] text-white shadow-[#1E5AA8]/20"
        }`}
      >
        <FolderHeart size={16} />
        <span>In den Plan</span>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-3 w-80 bg-white border border-slate-200/80 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h4 className="text-[13px] font-bold text-[#0B1F3A]">Zu Playlist hinzufügen</h4>
            <button
              onClick={() => setIsOpen(false)}
              className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 transition-colors"
            >
              <X size={14} />
            </button>
          </div>

          {/* Neue Playlist Button */}
          <button
            onClick={() => {
              setShowCreateModal(true);
              setIsOpen(false);
            }}
            className="w-full px-4 py-3 flex items-center gap-3 text-[13px] font-semibold text-[#1E5AA8] hover:bg-[#EEF3F8] transition-colors border-b border-slate-100"
          >
            <div className="w-8 h-8 rounded-lg bg-[#EEF3F8] flex items-center justify-center">
              <Plus size={16} />
            </div>
            Neue Playlist erstellen
          </button>

          {/* Playlist List */}
          <div className="max-h-64 overflow-y-auto">
            {isLoading ? (
              <div className="py-8 flex items-center justify-center">
                <Loader2 size={20} className="text-slate-400 animate-spin" />
              </div>
            ) : playlists.length === 0 ? (
              <div className="py-6 px-4 text-center">
                <p className="text-[13px] text-slate-500">Noch keine Playlists</p>
                <p className="text-[11px] text-slate-400 mt-1">Erstelle deine erste Playlist</p>
              </div>
            ) : (
              playlists.map((playlist) => (
                <button
                  key={playlist.id}
                  onClick={() => togglePlaylist(playlist.id)}
                  disabled={loadingMap[playlist.id]}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-slate-500">
                      {playlist.visibility === "PRIVATE" ? (
                        <Lock size={14} />
                      ) : playlist.visibility === "TEAM" ? (
                        <Users size={14} />
                      ) : (
                        <Globe size={14} />
                      )}
                    </div>
                    <div className="text-left min-w-0">
                      <p className="text-[13px] font-semibold text-[#0B1F3A] truncate">
                        {playlist.title}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {playlist.count} {playlist.count === 1 ? "Drill" : "Drills"}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ml-2 ${
                      checkedMap[playlist.id]
                        ? "bg-[#1E5AA8] border-[#1E5AA8]"
                        : "border-slate-300 group-hover:border-slate-400"
                    }`}
                  >
                    {loadingMap[playlist.id] ? (
                      <Loader2 size={12} className="text-white animate-spin" />
                    ) : checkedMap[playlist.id] ? (
                      <Check size={12} className="text-white" strokeWidth={3} />
                    ) : null}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Create Playlist Modal */}
      {showCreateModal && (
        <CreatePlaylistModal
          onClose={() => setShowCreateModal(false)}
          onCreated={handlePlaylistCreated}
        />
      )}
    </div>
  );
}
