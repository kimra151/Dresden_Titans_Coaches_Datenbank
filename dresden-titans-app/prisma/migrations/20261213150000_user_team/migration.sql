-- Kopie des Teams aus Clerk, damit sich Team-Playlists in der Datenbank filtern lassen
ALTER TABLE "User" ADD COLUMN     "team" TEXT;

-- CreateIndex
CREATE INDEX "Playlist_visibility_updatedAt_idx" ON "Playlist"("visibility", "updatedAt" DESC);
