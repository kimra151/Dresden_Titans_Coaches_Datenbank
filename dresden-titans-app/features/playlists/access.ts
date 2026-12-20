import type { Prisma } from "@prisma/client";

// Gelöschte oder nicht (mehr) freigegebene Drills bleiben in der Playlist gespeichert,
// werden aber nicht angezeigt. Werden sie wieder freigegeben, sind sie zurück.
export const VISIBLE_DRILL = { status: "APPROVED", deletedAt: null } satisfies Prisma.DrillWhereInput;

/**
 * Wer darf eine Playlist sehen? Der Besitzer immer, bei PUBLIC jeder angemeldete Coach,
 * bei TEAM nur Coaches mit demselben Team. Ohne Team gibt es keine Team-Playlists,
 * sonst sähen sich alle Coaches ohne Team gegenseitig.
 * Ändern darf nur der Besitzer, dafür filtern die Actions auf authorId.
 */
export function visiblePlaylistWhere(viewer: { id: string; team: string | null }): Prisma.PlaylistWhereInput {
  return {
    OR: [
      { authorId: viewer.id },
      { visibility: "PUBLIC" },
      ...(viewer.team ? [{ visibility: "TEAM" as const, author: { team: viewer.team } }] : []),
    ],
  };
}
