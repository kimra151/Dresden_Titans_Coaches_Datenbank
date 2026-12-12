import 'server-only'; // npm i server-only
import { cache } from 'react';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { roleHas, parseRole, type Permission } from '@/lib/roles';
import type { User } from '@prisma/client';

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const { userId: clerkId } = await auth(); // Clerk v6: auth() ist async
  if (!clerkId) return null;

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (user) return user;

  // Self-Healing: Webhook lief dem ersten Login hinterher → aus Clerk nachziehen.
  // Läuft nur in den ersten Sekunden pro User, danach greift der Lookup oben.
  try {
    const client = await clerkClient(); // Clerk v6: clerkClient ist async
    const cu = await client.users.getUser(clerkId);
    const metadata = cu.publicMetadata as Record<string, unknown> | undefined;
    const email =
      cu.emailAddresses.find((e) => e.id === cu.primaryEmailAddressId)
        ?.emailAddress ?? cu.emailAddresses[0]?.emailAddress ?? null;

    return prisma.user.upsert({
      where: { clerkId },
      create: {
        clerkId,
        email,
        name: [cu.firstName, cu.lastName].filter(Boolean).join(' ') || 'Unbekannter Trainer',
        avatar: cu.imageUrl,
        role: parseRole(metadata?.role),
      },
      update: {}, // Webhook ist Source of Truth → hier nichts überschreiben
    });
  } catch (err) {
    console.error('[auth] Self-Healing fehlgeschlagen:', err);
    return null;
  }
});

export async function hasPermission(permission: Permission): Promise<boolean> {
  const user = await getCurrentUser();
  // parseRole, weil user.role aus der DB als string kommt –
  // ungültiger Wert → automatisch Least Privilege
  return user !== null && roleHas(parseRole(user.role), permission);
}