import { notFound } from "next/navigation";
import { getPlaylistWithDrills } from "@/features/playlists/actions/playlists";
import { PlaylistDetailView } from "@/features/playlists/components/PlaylistDetailView";

interface PlaylistDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PlaylistDetailPage({ params }: PlaylistDetailPageProps) {
  const { id } = await params;
  const result = await getPlaylistWithDrills(id);

  if (!result.success) {
    notFound();
  }

  return <PlaylistDetailView playlist={result.playlist} />;
}
