import { Suspense } from "react";
import { getUserPlaylists } from "@/lib/actions/playlists";
import { PlaylistGrid } from "@/components/playlists/PlaylistGrid";
import { PlaylistSkeleton } from "@/components/playlists/PlaylistSkeleton";
import { FolderHeart, Plus } from "lucide-react";
import Link from "next/link";

export default async function PlaylistsPage() {
  const playlistsPromise = getUserPlaylists();

  return (
    <div className="max-w-[1400px] mx-auto pb-16 px-4 sm:px-6 animate-in fade-in duration-500">

      {/* Header */}
      <div className="mb-10 mt-2 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-[#1E5AA8]/10 flex items-center justify-center text-[#1E5AA8] shadow-sm">
              <FolderHeart size={24} strokeWidth={2.5} />
            </div>
            <h1 className="font-montserrat font-bold text-3xl text-[#0B1F3A] uppercase tracking-tight">
              Meine Playlists
            </h1>
          </div>
          <p className="text-slate-500 text-[15px] ml-16 max-w-2xl leading-relaxed">
            Deine persönlichen Sammlungen. Speichere Drills für bestimmte Teams, Schwerpunkte oder zukünftige Trainingspläne.
          </p>
        </div>

        <Link
          href="/player-dev/playlists/new"
          className="flex items-center gap-2 px-5 py-3 bg-[#0B1F3A] hover:bg-[#1E5AA8] text-white rounded-xl font-bold text-[13px] transition-all shadow-lg shadow-[#0B1F3A]/20 active:scale-95 shrink-0"
        >
          <Plus size={18} /> Neue Playlist
        </Link>
      </div>

      <Suspense fallback={<PlaylistSkeleton />}>
        <PlaylistGrid data={playlistsPromise} />
      </Suspense>
    </div>
  );
}
