import 'server-only';
import { cache } from 'react';
import { after } from 'next/server';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { roleHas, parseRole, type Permission } from '@/lib/roles';
import { parseTeam } from '@/lib/profile';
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

/**
 * Guard für Server Actions: wirft UNAUTHORIZED bzw. FORBIDDEN.
 * Jede Action braucht ihn selbst – proxy.ts allein schützt Actions nicht,
 * weil sie sich auch über öffentliche Seiten aufrufen lassen.
 */
export async function requireUser(permission?: Permission): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new Error('UNAUTHORIZED');
  if (permission && !roleHas(parseRole(user.role), permission)) {
    throw new Error('FORBIDDEN');
  }
  return user;
}
