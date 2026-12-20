"use client";

import { createContext, useContext, useEffect, useEffectEvent, useState } from "react";

type Loaded = { success: boolean; loadedAt?: number };

/**
 * Nach revalidatePath blieb bis Next 16.2.12 manchmal der alte Stand stehen (React-Fehler, docs/KARTEN.md).
 * Mit Next 16.5.1 behoben, dieser Umweg ist vermutlich überflüssig.
 * Darum lädt die Seite nach dem Speichern selbst nach. Es gilt der neuere Stand, solange `key` passt.
 * Verglichen wird die Serveruhr: Bei mehreren Server-Instanzen müssen die Uhren gleich gehen.
 */
export function useFresh<T extends Loaded>(server: T, key: string, load: () => Promise<T>): [T, () => Promise<void>] {
  const [own, setOwn] = useState<{ key: string; data: T }>();
  const isOwnLater = (own?.data.loadedAt ?? 0) > (server.loadedAt ?? 0);

  async function reload() {
    const data = await load().catch(() => null);
    // Scheitert nur das Nachladen, bleibt die Liste stehen. Gespeichert ist die Änderung trotzdem.
    if (data?.success) setOwn({ key, data });
  }

  // Filter während des Speicherns gewechselt: Der Stand vom Server kann älter sein als die Änderung
  const isOutdated = isOwnLater && own?.key !== key;
  const loadCurrent = useEffectEvent(load);
  useEffect(() => {
    if (!isOutdated) return;
    loadCurrent().then(
      (data) => data.success && setOwn({ key, data }),
      () => {}, // wie oben: Dann bleibt der Stand vom Server stehen
    );
  }, [isOutdated, key]);

  return [own && own.key === key && isOwnLater ? own.data : server, reload];
}

export const ReloadContext = createContext<() => Promise<void>>(async () => {});
/** Lädt die umgebende Liste oder Detailseite neu */
export const useReload = () => useContext(ReloadContext);
