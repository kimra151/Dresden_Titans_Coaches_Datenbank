import { Suspense } from "react";
import Link from "next/link";
import { FolderHeart, Plus } from "lucide-react";
import { getSharedPlaylists, getUserPlaylists } from "@/features/playlists/actions/playlists";
import { PageHeader } from "@/features/drills/components/PageHeader";
import { PlaylistGrid } from "@/features/playlists/components/PlaylistGrid";
import { PlaylistSkeleton } from "@/features/playlists/components/PlaylistSkeleton";
import { PRIMARY } from "@/features/practice-plans/components/styles";

export default function PlaylistsPage() {
  const playlistsPromise = getUserPlaylists();
  const sharedPromise = getSharedPlaylists();

  return (
    <div className="page-container">
      <PageHeader
        icon={FolderHeart}
        title="Meine Playlists"
        text="Deine persönlichen Sammlungen. Speichere Drills für bestimmte Teams, Schwerpunkte oder zukünftige Trainingspläne."
        action={
          <Link href="/playlists/new" className={PRIMARY}>
            <Plus size={16} aria-hidden /> Neue Playlist
          </Link>
        }
      />

      <Suspense fallback={<PlaylistSkeleton />}>
        <PlaylistGrid data={playlistsPromise} />
      </Suspense>

      <section aria-labelledby="shared-playlists" className="mt-10 md:mt-16">
        <h2 id="shared-playlists" className="font-montserrat text-xl font-bold text-navy">
          Von anderen Coaches geteilt
        </h2>
        <p className="mb-4 mt-1 text-sm text-slate md:mb-8">Öffentliche Playlists und die Playlists deines Teams.</p>
        <Suspense fallback={<PlaylistSkeleton />}>
          <PlaylistGrid data={sharedPromise} shared />
        </Suspense>
      </section>
    </div>
  );
}
