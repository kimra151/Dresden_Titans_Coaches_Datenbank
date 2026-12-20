"use client";

import { use } from "react";
import Link from "next/link";
import { Globe, Lock, Users } from "lucide-react";
import { EmptyState } from "@/features/drills/components/EmptyState";
import { CourtPlaceholder } from "@/features/drills/components/DrillCardParts";
import type { getUserPlaylists } from "@/features/playlists/actions/playlists";

interface PlaylistGridProps {
  data: ReturnType<typeof getUserPlaylists>;
  /** Playlists anderer Coaches: zeigt den Namen des Besitzers */
  shared?: boolean;
}

const VISIBILITY = {
  PRIVATE: { label: "Privat", icon: Lock },
  TEAM: { label: "Team", icon: Users },
  PUBLIC: { label: "Öffentlich", icon: Globe },
};

/** Unter md eine randlose Liste auf Weiß, ab md zwei Spalten, ab xl drei; je Playlist ein Bild, kein Kartenstapel */
export function PlaylistGrid({ data, shared = false }: PlaylistGridProps) {
  const result = use(data);

  if (!result.success) return <p className="text-sm text-slate">Fehler beim Laden der Playlists.</p>;

  const playlists = result.playlists;

  if (playlists.length === 0 && shared) {
    return <p className="text-sm text-slate">Noch hat niemand eine Playlist mit dir geteilt.</p>;
  }

  if (playlists.length === 0) {
    return (
      <EmptyState
        title="Noch keine Playlists"
        text="Erstelle deine erste Playlist, um Drills zu organisieren und für Trainingspläne vorzubereiten."
      />
    );
  }

  return (
    <ul className="-mx-4 flex flex-col bg-white md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:bg-transparent xl:grid-cols-3 2xl:grid-cols-4">
      {playlists.map((playlist) => {
        const image = playlist.drills.find((drill) => drill.posterImage)?.posterImage;
        const { label, icon: VisibilityIcon } = VISIBILITY[playlist.visibility];
        return (
          <li
            key={playlist.id}
            className="group relative flex gap-3 border-b border-neutral/60 bg-white px-4 py-3 has-[a:focus-visible]:ring-[3px] has-[a:focus-visible]:ring-primary max-md:has-[a:focus-visible]:ring-inset md:flex-col md:gap-0 md:overflow-hidden md:rounded-2xl md:border md:p-0 md:hover:border-primary/40"
          >
            <div className="relative aspect-[16/10] w-[120px] shrink-0 self-start overflow-hidden rounded-lg bg-ice md:w-full md:rounded-none">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element -- Domain des Buckets steht noch nicht fest
                <img src={image} alt="" loading="lazy" className="size-full object-cover" />
              ) : (
                <CourtPlaceholder />
              )}
            </div>
            <div className="min-w-0 flex-1 md:p-4">
              <h2 className="line-clamp-2 break-words font-montserrat text-base font-bold leading-snug text-navy group-hover:text-primary">
                {/* after: macht die ganze Zeile klickbar, vorgelesen wird nur der Titel */}
                <Link href={`/playlists/${playlist.id}`} className="outline-none after:absolute after:inset-0">
                  {playlist.title}
                </Link>
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate">
                <span className="tabular-nums">
                  {playlist.count} {playlist.count === 1 ? "Drill" : "Drills"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <VisibilityIcon size={12} aria-hidden />
                  {label}
                </span>
                {shared && <span className="break-words">von {playlist.authorName}</span>}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
