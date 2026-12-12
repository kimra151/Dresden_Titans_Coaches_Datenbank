import { notFound } from "next/navigation";
import { getPlaylistWithDrills } from "@/lib/actions/playlists";
import { PlaylistDetailView } from "@/components/playlists/PlaylistDetailView";

interface PlaylistDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PlaylistDetailPage({ params }: PlaylistDetailPageProps) {
  const { id } = await params;
  const result = await getPlaylistWithDrills(id);

  if (!result.success || !result.playlist) {
    notFound();
  }

  return (
    <PlaylistDetailView
      playlist={{
        ...result.playlist,
        drills: result.playlist.drills.map((item) => ({
          id: item.drill.id,
          title: item.drill.title,
          category: item.drill.category,
          duration: String(item.drill.duration),
          posterImage: item.drill.posterImage,
          author: item.drill.author,
        })),
      }}
    />
  );
}
