import 'server-only';
import { cache } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { prisma } from '@/shared/lib/prisma';
import { CATEGORIES, MAX_VIDEO_MB } from '@/features/drills/validation';

export interface SystemSettings {
  maintenanceMode: boolean;
  announcementActive: boolean;
  announcementText: string | null;
  maxUploadSizeMB: number;
  /** Schlüssel der abgeschalteten Kategorien */
  inactiveCategories: string[];
}

const DEFAULTS: SystemSettings = {
  maintenanceMode: false,
  announcementActive: false,
  announcementText: null,
  maxUploadSizeMB: MAX_VIDEO_MB,
  inactiveCategories: [],
};

/** Einstellungen für App und Server, je Anfrage einmal gelesen. Bei einem Fehler gelten die Standardwerte. */
export const getSystemSettings = cache(async (): Promise<SystemSettings> => {
  try {
    const [row, categories] = await Promise.all([
      prisma.systemSetting.findUnique({
        where: { id: 'singleton' },
        select: { maintenanceMode: true, announcementActive: true, announcementText: true, maxUploadSizeMB: true },
      }),
      prisma.categoryConfig.findMany({ where: { isActive: false }, select: { key: true } }),
    ]);
    const inactiveCategories = categories.map(({ key }) => key).filter((key) => (CATEGORIES as readonly string[]).includes(key));
    return { ...DEFAULTS, ...row, inactiveCategories };
  } catch (error) {
    unstable_rethrow(error); // interne Next-Fehler (dynamische Seite) nicht verschlucken
    console.error('[system-settings] Einstellungen nicht lesbar, Standardwerte gelten:', error);
    return DEFAULTS;
  }
});
