"use server";

import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { cache as reactCache } from "react";
import type { Visibility } from "@prisma/client";

// ═══════════════════════════════════════════════════════════════
// HILFSFUNKTION: Aktuellen User aus Clerk holen
// ═══════════════════════════════════════════════════════════════
async function getCurrentUser() {
  /*const { userId: clerkId } = await auth();*/
  const clerkId = "local-test-user-123"; 

  if (!clerkId) throw new Error("Nicht authentifiziert");

  const user = await prisma.user.findUnique({
    where: { clerkId },
    select: { id: true }, // Wir brauchen nur die ID
  });

  if (!user) throw new Error("User nicht in Datenbank gefunden");
  return user;
}

// ═══════════════════════════════════════════════════════════════
// 1. ALLE PLAYLISTS DES USERS (Mit Caching)
// ═══════════════════════════════════════════════════════════════
export const getUserPlaylists = reactCache(async () => {
  try {
    const user = await getCurrentUser();

    const cachedFetch = unstable_cache(
      async () => {
        const playlists = await prisma.playlist.findMany({
          where: { authorId: user.id },
          include: {
            // _count ist effizienter als alle Drills zu laden, nur um sie zu zählen
            _count: { select: { drills: true } },
            // Nur die ersten 4 Drills laden, falls du Thumbnails anzeigen willst
            // (Sonst das 'include' für drills ganz weglassen, wenn du sie nicht in der Liste brauchst)
            drills: {
              take: 4, 
              orderBy: { order: "asc" },
              select: {
                order: true,
                drill: {
                  select: { id: true, posterImage: true, title: true, category: true, duration: true }
                }
              }
            },
          },
          orderBy: { updatedAt: "desc" },
        });

        // Serialisierung für den Client
        return playlists.map((p) => ({
          id: p.id,
          title: p.title,
          description: p.description,
          visibility: p.visibility,
          count: p._count.drills,
          updatedAt: p.updatedAt.toISOString(),
          drills: p.drills.map((pd) => ({
            id: pd.drill.id,
            title: pd.drill.title,
            category: pd.drill.category,
            posterImage: pd.drill.posterImage,
            duration: pd.drill.duration,
            order: pd.order,
          })),
        }));
      },
      [`user-playlists-${user.id}`],
      { revalidate: 60, tags: [`playlists-${user.id}`] }
    );

    const data = await cachedFetch();
    return { success: true as const, playlists: data };
  } catch (error) {
    console.error("getUserPlaylists error:", error);
    return { success: false as const, error: "Fehler beim Laden der Playlists." };
  }
});

// ═══════════════════════════════════════════════════════════════
// 2. EINZELNE PLAYLIST MIT DRILLS (Mit Caching & Serialisierung!)
// ═══════════════════════════════════════════════════════════════
export const getPlaylistWithDrills = reactCache(async (playlistId: string) => {
  try {
    const user = await getCurrentUser();

    const cachedFetch = unstable_cache(
      async () => {
        const playlist = await prisma.playlist.findFirst({
          where: { id: playlistId, authorId: user.id },
          include: {
            drills: {
              include: {
                drill: {
                  // select statt include, um unnötige Felder (wie videoUrl Blob) nicht zu laden
                  select: { 
                    id: true, 
                    title: true, 
                    category: true, 
                    posterImage: true, 
                    duration: true,
                    author: { select: { name: true, avatar: true } } 
                  },
                },
              },
              orderBy: { order: "asc" },
            },
          },
        });

        if (!playlist) return null;

        // WICHTIG: Serialisieren, damit Next.js es an Client geben kann!
        return {
          ...playlist,
          createdAt: playlist.createdAt.toISOString(),
          updatedAt: playlist.updatedAt.toISOString(),
          drills: playlist.drills.map((pd) => ({
            ...pd,
            drill: {
              ...pd.drill,
            }
          }))
        };
      },
      [`playlist-detail-${playlistId}`],
      { revalidate: 60, tags: [`playlist-${playlistId}`] }
    );

    const playlist = await cachedFetch();

    if (!playlist) {
      return { success: false as const, error: "Playlist nicht gefunden." };
    }

    return { success: true as const, playlist };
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
    const user = await getCurrentUser();

    // Validierung
    if (!title || title.trim().length === 0 || title.length > 100) {
      return { success: false as const, error: "Ungültiger Titel." };
    }

    const playlist = await prisma.playlist.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        visibility,
        authorId: user.id,
      },
    });

    revalidatePath("/player-dev/playlists");
    revalidateTag(`playlists-${user.id}`, "default"); // Cache invalidieren

    return { success: true as const, playlist };
  } catch (error) {
    console.error("createPlaylist error:", error);
    return { success: false as const, error: "Fehler beim Erstellen der Playlist." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 4. DRILL ZU PLAYLIST HINZUFÜGEN
// ═══════════════════════════════════════════════════════════════
export async function addDrillToPlaylist(playlistId: string, drillId: string) {
  try {
    const user = await getCurrentUser();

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

    revalidatePath("/player-dev/playlists");
    revalidateTag(`playlist-${playlistId}`, "default");
    revalidateTag(`playlists-${user.id}`, "default");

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
export async function removeDrillFromPlaylist(playlistId: string, drillId: string) {
  try {
    const user = await getCurrentUser();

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

    revalidatePath("/player-dev/playlists");
    revalidateTag(`playlist-${playlistId}`, "default");
    revalidateTag(`playlists-${user.id}`, "default");

    return { success: true as const };
  } catch (error) {
    console.error("removeDrillFromPlaylist error:", error);
    return { success: false as const, error: "Fehler beim Entfernen." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 6. PRÜFEN OB DRILL IN PLAYLIST IST (Optimiert)
// ═══════════════════════════════════════════════════════════════
export async function isDrillInPlaylist(playlistId: string, drillId: string) {
  try {
    const user = await getCurrentUser();

    // Alles in einer einzigen Query prüfen!
    const existing = await prisma.playlistDrill.findFirst({
      where: {
        playlistId,
        drillId,
        playlist: { authorId: user.id }, // Gleichzeitig Ownership prüfen
      },
      select: { playlistId: true, drillId: true },
    });

    return { success: true as const, isInPlaylist: !!existing };
  } catch (error) {
    return { success: false as const, error: "Fehler beim Prüfen." };
  }
}

// ═══════════════════════════════════════════════════════════════
// 7. PLAYLIST LÖSCHEN
// ═══════════════════════════════════════════════════════════════
export async function deletePlaylist(playlistId: string) {
  try {
    const user = await getCurrentUser();

    // deleteMany gibt 0 zurück, wenn nichts gelöscht wurde (z.B. weil authorId nicht stimmt)
    const result = await prisma.playlist.deleteMany({
      where: { id: playlistId, authorId: user.id },
    });

    if (result.count === 0) {
      return { success: false as const, error: "Playlist nicht gefunden oder nicht berechtigt." };
    }

    revalidatePath("/player-dev/playlists");
    revalidateTag(`playlist-${playlistId}`, "default");
    revalidateTag(`playlists-${user.id}`, "default");

    return { success: true as const };
  } catch (error) {
    console.error("deletePlaylist error:", error);
    return { success: false as const, error: "Fehler beim Löschen." };
  }
}