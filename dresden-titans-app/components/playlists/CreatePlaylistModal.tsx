"use client";

import { useState, useRef, useEffect } from "react";
import { X, Plus, Loader2, Lock, Globe, Users } from "lucide-react";
import { createPlaylist } from "@/lib/actions/playlists";
import type { Visibility } from "@prisma/client";

interface CreatePlaylistModalProps {
  onClose: () => void;
  onCreated: (playlist: { id: string; title: string; visibility: Visibility }) => void;
}

export function CreatePlaylistModal({ onClose, onCreated }: CreatePlaylistModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("PRIVATE");
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // ESC schließt
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isLoading) return;

    setIsLoading(true);
    const result = await createPlaylist(title.trim(), visibility, description.trim() || undefined);
    setIsLoading(false);

    if (result.success && result.playlist) {
      onCreated({
        id: result.playlist.id,
        title: result.playlist.title,
        visibility: result.playlist.visibility,
      });
      onClose();
    }
  };

  const visOptions: { value: Visibility; label: string; icon: React.ReactNode; desc: string }[] = [
    { value: "PRIVATE", label: "Privat", icon: <Lock size={14} />, desc: "Nur du kannst diese Playlist sehen" },
    { value: "TEAM", label: "Team", icon: <Users size={14} />, desc: "Für dein Coaching-Team sichtbar" },
    { value: "PUBLIC", label: "Öffentlich", icon: <Globe size={14} />, desc: "Für alle sichtbar" },
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-[#0B1F3A]/60 animate-in fade-in duration-200" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-[16px] text-[#0B1F3A]">Neue Playlist erstellen</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 hover:text-[#0B1F3A] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Title */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
              Titel
            </label>
            <input
              ref={inputRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="z.B. U14 Warm-Up Games"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] font-medium focus:bg-white focus:border-[#6DB7FF] focus:ring-4 focus:ring-[#6DB7FF]/10 transition-all outline-none"
              maxLength={60}
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
              Beschreibung (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Was ist der Fokus dieser Playlist?"
              rows={3}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] font-medium focus:bg-white focus:border-[#6DB7FF] focus:ring-4 focus:ring-[#6DB7FF]/10 transition-all outline-none resize-none"
              maxLength={200}
            />
          </div>

          {/* Visibility */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
              Sichtbarkeit
            </label>
            <div className="grid grid-cols-3 gap-2">
              {visOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setVisibility(opt.value)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all text-center ${
                    visibility === opt.value
                      ? "border-[#1E5AA8] bg-[#EEF3F8] text-[#1E5AA8]"
                      : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
                  }`}
                >
                  {opt.icon}
                  <span className="text-[12px] font-bold">{opt.label}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              {visOptions.find((v) => v.value === visibility)?.desc}
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={!title.trim() || isLoading}
            className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-[#0B1F3A] hover:bg-[#1E5AA8] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold text-[13px] transition-all shadow-lg shadow-[#0B1F3A]/20 active:scale-95"
          >
            {isLoading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Plus size={16} />
            )}
            Playlist erstellen
          </button>
        </form>
      </div>
    </div>
  );
}
