import { notFound } from "next/navigation";
import { getPlaylistWithDrills } from "@/lib/actions/playlists";
import { PlaylistDetailView } from "@/components/playlists/PlaylistDetailView";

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
