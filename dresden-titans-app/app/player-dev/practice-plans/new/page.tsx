"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createPracticePlan } from "@/lib/actions/practice-plans";
import { ArrowLeft, Plus, Loader2, FileText } from "lucide-react";
import Link from "next/link";

export default function NewPracticePlanPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [team, setTeam] = useState("");
  const [date, setDate] = useState("");
  const [playerCount, setPlayerCount] = useState("");
  const [courtCount, setCourtCount] = useState("");
  const [planDuration, setPlanDuration] = useState("");
  const [theme, setTheme] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isCreating) return;

    setIsCreating(true);
    const result = await createPracticePlan({
      title: title.trim(),
      team: team || undefined,
      date: date ? new Date(date) : undefined,
      playerCount: playerCount || undefined,
      courtCount: courtCount || undefined,
      duration: planDuration || undefined,
      theme: theme || undefined,
    });
    setIsCreating(false);

    if (result.success && result.plan) {
      router.push(`/player-dev/practice-plans/${result.plan.id}`);
    }
  };

  return (
    <div className="max-w-[600px] mx-auto pb-16 px-4 sm:px-6 animate-in fade-in duration-500">
      <Link
        href="/player-dev/practice-plans"
        className="inline-flex items-center gap-2 text-[13px] font-semibold text-slate-500 hover:text-[#1E5AA8] transition-colors mb-6 mt-2"
      >
        <ArrowLeft size={16} /> Zurück zu Trainingsplänen
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[#1E5AA8]/10 flex items-center justify-center text-[#1E5AA8]">
              <FileText size={20} />
            </div>
            <h1 className="font-montserrat font-bold text-2xl text-[#0B1F3A]">
              Neuer Trainingsplan
            </h1>
          </div>
          <p className="text-slate-500 text-[14px] mt-1">
            Erstelle einen neuen Plan. Du kannst anschließend Drills aus deinen Playlists per Drag & Drop hinzufügen.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {/* Titel */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
              Titel *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="z.B. U12a – Pässe aus Dribble"
              required
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] font-medium text-[#0B1F3A] focus:bg-white focus:border-[#6DB7FF] focus:ring-4 focus:ring-[#6DB7FF]/10 transition-all outline-none"
            />
          </div>

          {/* Thema */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
              Thema / Schwerpunkt
            </label>
            <input
              type="text"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="z.B. Pässe aus Dribble, Finishes, Rhythmuswechsel"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] font-medium text-[#0B1F3A] focus:bg-white focus:border-[#6DB7FF] focus:ring-4 focus:ring-[#6DB7FF]/10 transition-all outline-none"
            />
          </div>

          {/* Meta Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                Team
              </label>
              <input
                type="text"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                placeholder="U12a"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] font-medium text-[#0B1F3A] focus:bg-white focus:border-[#6DB7FF] focus:ring-4 focus:ring-[#6DB7FF]/10 transition-all outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                Datum
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] font-medium text-[#0B1F3A] focus:bg-white focus:border-[#6DB7FF] focus:ring-4 focus:ring-[#6DB7FF]/10 transition-all outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                Spieler
              </label>
              <input
                type="text"
                value={playerCount}
                onChange={(e) => setPlayerCount(e.target.value)}
                placeholder="ca 10-16"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] font-medium text-[#0B1F3A] focus:bg-white focus:border-[#6DB7FF] focus:ring-4 focus:ring-[#6DB7FF]/10 transition-all outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                Felder
              </label>
              <input
                type="text"
                value={courtCount}
                onChange={(e) => setCourtCount(e.target.value)}
                placeholder="1"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] font-medium text-[#0B1F3A] focus:bg-white focus:border-[#6DB7FF] focus:ring-4 focus:ring-[#6DB7FF]/10 transition-all outline-none"
              />
            </div>
          </div>

          {/* Gesamtdauer */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
              Gesamtdauer
            </label>
            <input
              type="text"
              value={planDuration}
              onChange={(e) => setPlanDuration(e.target.value)}
              placeholder="90+30"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] font-medium text-[#0B1F3A] focus:bg-white focus:border-[#6DB7FF] focus:ring-4 focus:ring-[#6DB7FF]/10 transition-all outline-none"
            />
          </div>

          {/* Buttons */}
          <div className="pt-4 flex gap-3">
            <Link
              href="/player-dev/practice-plans"
              className="flex-1 px-5 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold text-[13px] text-center hover:bg-slate-200 transition-all"
            >
              Abbrechen
            </Link>
            <button
              type="submit"
              disabled={!title.trim() || isCreating}
              className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-[#0B1F3A] hover:bg-[#1E5AA8] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold text-[13px] transition-all shadow-lg shadow-[#0B1F3A]/20 active:scale-95"
            >
              {isCreating ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Plus size={16} />
              )}
              Plan erstellen
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
