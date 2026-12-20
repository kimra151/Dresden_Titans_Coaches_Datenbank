'use client';

import { useUser } from '@clerk/nextjs';
import { parseRole, roleHas, type Permission } from '@/features/auth/roles';

export function useRole() {
  const { isLoaded, isSignedIn, user } = useUser();
  const role = parseRole(user?.publicMetadata?.role);

  // NUR für UI-Entscheidungen! Die echte Prüfung passiert serverseitig.
  const can = (permission: Permission) =>
    isLoaded && !!isSignedIn && roleHas(role, permission); // Fix: Sign-In geprüft

  return { role, isLoaded, isSignedIn, can };
}