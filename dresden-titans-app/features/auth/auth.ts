import 'server-only';
import { cache } from 'react';
import { after } from 'next/server';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { prisma } from '@/shared/lib/prisma';
import { roleHas, parseRole, type Permission } from '@/features/auth/roles';
import { parseTeam } from '@/features/profile/profile';
import { getSystemSettings } from '@/features/admin/system-settings';
import { MAINTENANCE_MESSAGE } from '@/features/drills/types';
import type { User } from '@prisma/client';

/** Angemeldeter, nicht gesperrter User – sonst null. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const { userId: clerkId } = await auth();
  if (!clerkId) return null;

  const user =
    (await prisma.user.findUnique({ where: { clerkId } })) ??
    (await createFromClerk(clerkId));

  // Clerk-Tokens leben nach einer Sperre noch bis zu 60 s weiter
  if (user?.status !== 'ACTIVE') return null;

  trackActivity(user);
  return user;
});

// Höchstens ein Schreibzugriff pro User und Tag, nach der Antwort
function trackActivity({ id, lastLoginAt }: User) {
  if (lastLoginAt && Date.now() - lastLoginAt.getTime() < 24 * 60 * 60 * 1000) return;
  after(async () => {
    try {
      await prisma.user.updateMany({ where: { id }, data: { lastLoginAt: new Date() } });
    } catch (err) {
      console.error('[auth] Letzte Aktivität nicht gespeichert:', err);
    }
  });
}

// Der Webhook kann dem ersten Login hinterherlaufen (lokal kommt er gar nicht an)
async function createFromClerk(clerkId: string): Promise<User | null> {
  try {
    const client = await clerkClient();
    const cu = await client.users.getUser(clerkId);

    return await prisma.user.upsert({
      where: { clerkId },
      create: {
        clerkId,
        email: (cu.primaryEmailAddress ?? cu.emailAddresses[0])?.emailAddress ?? null,
        name: cu.fullName || cu.username || 'Unbekannter Trainer',
        avatar: cu.imageUrl,
        role: parseRole(cu.publicMetadata?.role),
        team: parseTeam(cu.publicMetadata?.team),
      },
      update: {}, // Webhook ist Source of Truth → hier nichts überschreiben
    });
  } catch (err) {
    console.error('[auth] User konnte nicht aus Clerk angelegt werden:', err);
    return null;
  }
}

/** Im Wartungsmodus kommen nur Admins durch */
export async function isLockedOut(user: User): Promise<boolean> {
  return parseRole(user.role) !== 'ADMIN' && (await getSystemSettings()).maintenanceMode;
}

/**
 * Guard für Server Actions: wirft UNAUTHORIZED, FORBIDDEN bzw. MAINTENANCE.
 * Jede Action braucht ihn selbst – proxy.ts allein schützt Actions nicht,
 * weil sie sich auch über öffentliche Seiten aufrufen lassen.
 */
export async function requireUser(permission?: Permission): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new Error('UNAUTHORIZED');
  if (permission && !roleHas(parseRole(user.role), permission)) {
    throw new Error('FORBIDDEN');
  }
  if (await isLockedOut(user)) throw new Error('MAINTENANCE');
  return user;
}

/** Verständliche Meldung, wenn requireUser() den Zugriff verweigert hat, sonst null */
export function authErrorMessage(error: unknown): string | null {
  if (!(error instanceof Error)) return null;
  if (error.message === 'UNAUTHORIZED') return 'Nicht authentifiziert.';
  if (error.message === 'MAINTENANCE') return MAINTENANCE_MESSAGE;
  if (error.message === 'FORBIDDEN') return 'Dafür fehlt dir die Berechtigung.';
  return null;
}

/** Fehlertext für die Antwort einer Action; nur Unerwartetes landet im Server-Log */
export function actionError(action: string, error: unknown, fallback: string): string {
  const authError = authErrorMessage(error);
  if (!authError) console.error(`[${action}] Fehler:`, error);
  return authError ?? fallback;
}
