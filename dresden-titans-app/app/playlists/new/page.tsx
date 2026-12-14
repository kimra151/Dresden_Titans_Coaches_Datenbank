"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Loader2, Lock, Globe, Users } from "lucide-react";
import { createPlaylist } from "@/lib/actions/playlists";
import type { Visibility } from "@prisma/client";
import Link from "next/link";

export default function NewPlaylistPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("PRIVATE");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isLoading) return;

    setIsLoading(true);
    setError("");
    const result = await createPlaylist(title.trim(), visibility, description.trim() || undefined);
    setIsLoading(false);

    if (result.success) router.push("/playlists");
    else setError(result.error);
  };

  const visOptions = [
    { value: "PRIVATE" as Visibility, label: "Privat", icon: <Lock size={14} />, desc: "Nur du kannst diese Playlist sehen" },
    { value: "TEAM" as Visibility, label: "Team", icon: <Users size={14} />, desc: "Für Coaches mit demselben Team sichtbar" },
    { value: "PUBLIC" as Visibility, label: "Öffentlich", icon: <Globe size={14} />, desc: "Für alle Coaches sichtbar" },
  ];

  return (
    <div className="max-w-[600px] mx-auto pb-16 px-4 sm:px-6 animate-in fade-in duration-500">
      <Link
        href="/playlists"
        className="inline-flex items-center gap-2 text-[13px] font-semibold text-slate-500 hover:text-[#1E5AA8] transition-colors mb-6 mt-2"
      >
        <ArrowLeft size={16} /> Zurück zu Playlists
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-slate-100">
          <h1 className="font-montserrat font-bold text-2xl text-[#0B1F3A]">Neue Playlist erstellen</h1>
          <p className="text-slate-500 text-[14px] mt-1">
            Organisiere deine Drills in thematischen Sammlungen.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
              Titel *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="z.B. U14 Warm-Up Games"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] font-medium focus:bg-white focus:border-[#6DB7FF] focus:ring-4 focus:ring-[#6DB7FF]/10 transition-all outline-none"
              maxLength={60}
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
              Beschreibung (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Was ist der Fokus dieser Playlist?"
              rows={4}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] font-medium focus:bg-white focus:border-[#6DB7FF] focus:ring-4 focus:ring-[#6DB7FF]/10 transition-all outline-none resize-none"
              maxLength={200}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">
              Sichtbarkeit
            </label>
            <div className="space-y-2">
              {visOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setVisibility(opt.value)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all text-left ${
                    visibility === opt.value
                      ? "border-[#1E5AA8] bg-[#EEF3F8]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    visibility === opt.value ? "bg-[#1E5AA8] text-white" : "bg-slate-100 text-slate-500"
                  }`}>
                    {opt.icon}
                  </div>
                  <div>
                    <p className={`text-[14px] font-bold ${visibility === opt.value ? "text-[#1E5AA8]" : "text-[#0B1F3A]"}`}>
                      {opt.label}
                    </p>
                    <p className="text-[12px] text-slate-400">{opt.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm font-semibold text-red-700">
              {error}
            </p>
          )}

          <div className="pt-4 flex gap-3">
            <Link
              href="/playlists"
              className="flex-1 px-5 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold text-[13px] text-center hover:bg-slate-200 transition-all"
            >
              Abbrechen
            </Link>
            <button
              type="submit"
              disabled={!title.trim() || isLoading}
              className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-[#0B1F3A] hover:bg-[#1E5AA8] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold text-[13px] transition-all shadow-lg shadow-[#0B1F3A]/20 active:scale-95"
            >
              {isLoading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Plus size={16} />
              )}
              Playlist erstellen
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
