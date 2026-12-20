import { FolderHeart } from "lucide-react";
import { PageHeader } from "@/features/drills/components/PageHeader";
import { PlaylistSkeleton } from "@/features/playlists/components/PlaylistSkeleton";

// Liegt in der Gruppe (list), damit /playlists/[id] und /playlists/new es nicht erben
export default function PlaylistsLoading() {
  return (
    <div className="page-container">
      <PageHeader icon={FolderHeart} title="Meine Playlists" text="Deine persönlichen Sammlungen. Speichere Drills für bestimmte Teams, Schwerpunkte oder zukünftige Trainingspläne." />
      <p className="sr-only">Playlists werden geladen…</p>
      <PlaylistSkeleton />
    </div>
  );
}
