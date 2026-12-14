"use server";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath, updateTag, unstable_cache } from "next/cache";
import { cache as reactCache } from "react";
import type { Prisma, Visibility } from "@prisma/client";
import { VISIBLE_DRILL, visiblePlaylistWhere } from "@/lib/playlist-access";
import { mergeOrder } from "@/lib/playlist-order";
import {
  createPlaylistSchema,
  drillOrderSchema,
  idSchema,
  updatePlaylistSchema,
  visibilitySchema,
  type UpdatePlaylistInput,
} from "@/lib/validations/training";

const TEAM_MISSING = "Wähle zuerst im Profil dein Team, dann kannst du Playlists mit ihm teilen.";

/** Playlists für die Übersicht, mit den ersten vier Drills für die Vorschaubilder */
async function fetchPlaylists(where: Prisma.PlaylistWhereInput, take?: number) {
  const playlists = await prisma.playlist.findMany({
    where,
    take,
    orderBy: { updatedAt: "desc" },
    select: {
      id: true, title: true, description: true, visibility: true, updatedAt: true,
      author: { select: { name: true } },
      _count: { select: { drills: { where: { drill: VISIBLE_DRILL } } } },
      drills: {
        where: { drill: VISIBLE_DRILL },
        take: 4,
        orderBy: { order: "asc" },
        select: { drill: { select: { id: true, posterImage: true, title: true, category: true, duration: true } } },
      },
    },
  });

  return playlists.map(({ _count, author, drills, ...playlist }) => ({
    ...playlist,
    updatedAt: playlist.updatedAt.toISOString(),
    authorName: author.name,
    count: _count.drills,
    drills: drills.map(({ drill }) => drill),
  }));
}

// ═══════════════════════════════════════════════════════════════
// 1. ALLE PLAYLISTS DES USERS (Mit Caching)
// ═══════════════════════════════════════════════════════════════
export const getUserPlaylists = reactCache(async () => {
  try {
    const user = await requireUser();

    const cachedFetch = unstable_cache(
      () => fetchPlaylists({ authorId: user.id }),
      [`user-playlists-v2-${user.id}`],
      { revalidate: 60, tags: [`playlists-${user.id}`, "drills"] }
    );

    return { success: true as const, playlists: await cachedFetch() };
  } catch (error) {
    console.error("getUserPlaylists error:", error);
    return { success: false as const, error: "Fehler beim Laden der Playlists." };
  }
});

// ═══════════════════════════════════════════════════════════════
// VON ANDEREN GETEILTE PLAYLISTS
// Bewusst ohne Cache: Stellt jemand auf „Privat“, gilt das sofort.
// ═══════════════════════════════════════════════════════════════
export const getSharedPlaylists = reactCache(async () => {
  try {
    const user = await requireUser();
    // ponytail: nur die 60 neuesten, Seitenzahlen ergänzen, falls es mehr werden
    const playlists = await fetchPlaylists(
      { AND: [visiblePlaylistWhere(user), { authorId: { not: user.id } }] },
      60
    );
    return { success: true as const, playlists };
  } catch (error) {
    console.error("getSharedPlaylists error:", error);
    return { success: false as const, error: "Fehler beim Laden der Playlists." };
  }
});

// ═══════════════════════════════════════════════════════════════
// 2. EINZELNE PLAYLIST MIT DRILLS (eigene oder geteilte)
// Ohne Cache, weil die Abfrage über die Sichtbarkeit entscheidet.
// ═══════════════════════════════════════════════════════════════
export const getPlaylistWithDrills = reactCache(async (playlistId: string) => {
  try {
    const user = await requireUser();

    const playlist = await prisma.playlist.findFirst({
      where: { id: idSchema.parse(playlistId), ...visiblePlaylistWhere(user) },
      select: {
        id: true, title: true, description: true, visibility: true, authorId: true,
        author: { select: { name: true } },
        drills: {
          where: { drill: VISIBLE_DRILL },
          orderBy: { order: "asc" },
          select: {
            drill: {
              select: {
                id: true, title: true, category: true, posterImage: true, duration: true,
                author: { select: { name: true, avatar: true } },
              },
            },
          },
        },
      },
    });

    if (!playlist) {
      return { success: false as const, error: "Playlist nicht gefunden." };
    }

    const { authorId, author, drills, ...rest } = playlist;
    return {
      success: true as const,
      playlist: {
        ...rest,
        authorName: author.name,
        isOwner: authorId === user.id,
        drills: drills.map(({ drill }) => drill),
      },
    };
  } catch (error) {
    console.error("getPlaylistWithDrills error:", error);
    return { success: false as const, error: "Fehler beim Laden der Playlist." };
  }
});

// ═══════════════════════════════════════════════════════════════
// 3. NEUE PLAYLIST ERSTELLEN
// ═══════════════════════════════════════════════════════════════
export async function createPlaylist(
  title: string,
  visibility: Visibility = "PRIVATE",
  description?: string
) {
  try {
    const user = await requireUser();

    const validation = createPlaylistSchema.safeParse({ title, visibility, description });
    if (!validation.success) return { success: false as const, error: validation.error.issues[0].message };

    if (validation.data.visibility === "TEAM" && !user.team) {
      return { success: false as const, error: TEAM_MISSING };
    }

    const playlist = await prisma.playlist.create({
      data: { ...validation.data, authorId: user.id },
    });

    revalidatePath("/playlists");
    updateTag(`playlists-${user.id}`); // Cache invalidieren

    return { success: true as const, playlist };
  } catch (error) {
    console.error("createPlaylist error:", error);
    return { success: false as const, error: "Fehler beim Erstellen der Playlist." };
  }
}

// ═══════════════════════════════════════════════════════════════
// SICHTBARKEIT ÄNDERN (nur der Besitzer)
// ═══════════════════════════════════════════════════════════════
export async function setPlaylistVisibility(rawPlaylistId: string, rawVisibility: Visibility) {
  try {
    const user = await requireUser();
    const id = idSchema.parse(rawPlaylistId);
    const visibility = visibilitySchema.parse(rawVisibility);
    if (visibility === "TEAM" && !user.team) return { success: false as const, error: TEAM_MISSING };

    const { count } = await prisma.playlist.updateMany({
      where: { id, authorId: user.id },
      data: { visibility },
    });
    if (count === 0) return { success: false as const, error: "Playlist nicht gefunden." };

    revalidatePath("/playlists");
    revalidatePath(`/playlists/${id}`);
    updateTag(`playlists-${user.id}`);
    return { success: true as const };
  } catch (error) {
    console.error("setPlaylistVisibility error:", error);
    return { success: false as const, error: "Sichtbarkeit konnte nicht geändert werden." };
  }
}

// ═══════════════════════════════════════════════════════════════
// TITEL UND BESCHREIBUNG ÄNDERN (nur der Besitzer)
// ═══════════════════════════════════════════════════════════════
export async function updatePlaylist(rawPlaylistId: string, rawData: UpdatePlaylistInput) {
  try {
    const user = await requireUser();
    const id = idSchema.parse(rawPlaylistId);
    const validation = updatePlaylistSchema.safeParse(rawData);
    if (!validation.success) return { success: false as const, error: validation.error.issues[0].message };

    const { count } = await prisma.playlist.updateMany({
      where: { id, authorId: user.id },
      data: validation.data,
    });
    if (count === 0) return { success: false as const, error: "Playlist nicht gefunden." };

    revalidatePath("/playlists");
    revalidatePath(`/playlists/${id}`);
    updateTag(`playlists-${user.id}`);
    return { success: true as const };
  } catch (error) {
    console.error("updatePlaylist error:", error);
    return { success: false as const, error: "Änderungen konnten nicht gespeichert werden." };
  }
}

// ═══════════════════════════════════════════════════════════════
// DRILLS SORTIEREN (nur der Besitzer)
// ═══════════════════════════════════════════════════════════════
export async function reorderPlaylist(rawPlaylistId: string, rawDrillIds: string[]) {
  try {
    const user = await requireUser();
    const id = idSchema.parse(rawPlaylistId);
    const drillIds = drillOrderSchema.parse(rawDrillIds);

    const playlist = await prisma.playlist.findFirst({
      where: { id, authorId: user.id },
      select: { drills: { orderBy: { order: "asc" }, select: { drillId: true } } },
    });
    if (!playlist) return { success: false as const, error: "Playlist nicht gefunden." };

    const order = mergeOrder(playlist.drills.map(({ drillId }) => drillId), drillIds);
    // Ein einziges UPDATE statt eines pro Drill, dadurch auch nie halb gespeichert
    await prisma.$executeRaw`
      UPDATE "PlaylistDrill"
      SET "order" = array_position(${order}::text[], "drillId") - 1
      WHERE "playlistId" = ${id} AND "drillId" = ANY(${order}::text[])`;

    revalidatePath("/playlists");
    revalidatePath(`/playlists/${id}`);
    updateTag(`playlists-${user.id}`);
    return { success: true as const };
  } catch (error) {
    console.error("reorderPlaylist error:", error);
    return { success: false as const, error: "Reihenfolge konnte nicht gespeichert werden." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 4. DRILL ZU PLAYLIST HINZUFÜGEN
// ═══════════════════════════════════════════════════════════════
export async function addDrillToPlaylist(rawPlaylistId: string, rawDrillId: string) {
  try {
    const user = await requireUser();
    const playlistId = idSchema.parse(rawPlaylistId);
    const drillId = idSchema.parse(rawDrillId);

    const drill = await prisma.drill.findFirst({
      where: { id: drillId, ...VISIBLE_DRILL },
      select: { id: true },
    });
    if (!drill) return { success: false as const, error: "Drill nicht gefunden oder noch nicht freigegeben." };

    // Prüfen ob Playlist dem User gehört UND gleichzeitig die max Order holen
    const playlist = await prisma.playlist.findFirst({
      where: { id: playlistId, authorId: user.id },
      select: {
        // Finde den Drill mit der höchsten Order
        drills: {
          orderBy: { order: "desc" },
          take: 1,
          select: { order: true },
        }
      },
    });

    if (!playlist) {
      return { success: false as const, error: "Playlist nicht gefunden." };
    }

    const newOrder = playlist.drills.length > 0 ? playlist.drills[0].order + 1 : 0;

    // Prisma wirft automatisch einen Fehler, wenn die Combo (playlistId, drillId) schon existiert
    await prisma.playlistDrill.create({
      data: {
        playlistId,
        drillId,
        order: newOrder,
      },
    });

    revalidatePath("/playlists");
    updateTag(`playlists-${user.id}`);

    return { success: true as const };
  } catch (error: any) {
    // P2002 ist der Prisma Fehlercode für Unique Constraint Violation
    if (error?.code === "P2002") {
      return { success: false as const, error: "Drill bereits in Playlist." };
    }
    console.error("addDrillToPlaylist error:", error);
    return { success: false as const, error: "Fehler beim Hinzufügen." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 5. DRILL AUS PLAYLIST ENTFERNEN (Mit Re-Ordering!)
// ═══════════════════════════════════════════════════════════════
export async function removeDrillFromPlaylist(rawPlaylistId: string, rawDrillId: string) {
  try {
    const user = await requireUser();
    const playlistId = idSchema.parse(rawPlaylistId);
    const drillId = idSchema.parse(rawDrillId);

    // Ownership prüfen UND den zu löschenden Drill finden (für die order)
    const playlist = await prisma.playlist.findFirst({
      where: { id: playlistId, authorId: user.id },
      include: {
        drills: {
          where: { drillId }, // Filtere direkt den Drill raus
          select: { order: true },
        }
      }
    });

    if (!playlist) {
      return { success: false as const, error: "Playlist nicht gefunden." };
    }

    if (playlist.drills.length === 0) {
      return { success: false as const, error: "Drill nicht in Playlist." };
    }

    const removedOrder = playlist.drills[0].order;

    // Transaktion: Löschen UND Aufrücken der Sortierung in einem Schritt
    await prisma.$transaction([
      prisma.playlistDrill.delete({
        where: { playlistId_drillId: { playlistId, drillId } },
      }),
      // Alle Drills, die nach dem gelöschten kamen, rücken eine Position auf
      prisma.playlistDrill.updateMany({
        where: { playlistId, order: { gt: removedOrder } },
        data: { order: { decrement: 1 } },
      }),
    ]);

    revalidatePath("/playlists");
    revalidatePath(`/playlists/${playlistId}`);
    updateTag(`playlists-${user.id}`);

    return { success: true as const };
  } catch (error) {
    console.error("removeDrillFromPlaylist error:", error);
    return { success: false as const, error: "Fehler beim Entfernen." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 6. EIGENE PLAYLISTS, DIE DEN DRILL ENTHALTEN
// getUserPlaylists liefert nur die ersten 4 Drills und taugt dafür nicht.
// ═══════════════════════════════════════════════════════════════
export async function getPlaylistIdsWithDrill(rawDrillId: string) {
  try {
    const user = await requireUser();
    const drillId = idSchema.parse(rawDrillId);

    const entries = await prisma.playlistDrill.findMany({
      where: { drillId, playlist: { authorId: user.id } },
      select: { playlistId: true },
    });

    return { success: true as const, playlistIds: entries.map((entry) => entry.playlistId) };
  } catch (error) {
    console.error("getPlaylistIdsWithDrill error:", error);
    return { success: false as const, error: "Fehler beim Laden der Playlists." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 7. PLAYLIST LÖSCHEN
// ═══════════════════════════════════════════════════════════════
export async function deletePlaylist(rawPlaylistId: string) {
  try {
    const user = await requireUser();
    const playlistId = idSchema.parse(rawPlaylistId);

    // deleteMany gibt 0 zurück, wenn nichts gelöscht wurde (z.B. weil authorId nicht stimmt)
    const result = await prisma.playlist.deleteMany({
      where: { id: playlistId, authorId: user.id },
    });

    if (result.count === 0) {
      return { success: false as const, error: "Playlist nicht gefunden oder nicht berechtigt." };
    }

    revalidatePath("/playlists");
    updateTag(`playlists-${user.id}`);

    return { success: true as const };
  } catch (error) {
    console.error("deletePlaylist error:", error);
    return { success: false as const, error: "Fehler beim Löschen." };
  }
}
