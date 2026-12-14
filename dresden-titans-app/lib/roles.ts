export const ROLES = ['JUGENDCOACH', 'COACH', 'HEADCOACH', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  JUGENDCOACH: 'Jugendcoach',
  COACH: 'Coach',
  HEADCOACH: 'Headcoach',
  ADMIN: 'Admin',
};

/** Least-Privilege-Fallback für ungültigen/fehlenden Input */
export const DEFAULT_ROLE: Role = 'JUGENDCOACH';

// WICHTIG: `as readonly Role[]`, NICHT `as const` – sonst wirft
// PERMISSIONS[x].includes(role: Role) einen Typfehler (Literal-Tupel vs. Role)
export const PERMISSIONS = {
  CAN_UPLOAD: ['COACH', 'HEADCOACH', 'ADMIN'] as readonly Role[],
  CAN_DELETE: ['HEADCOACH', 'ADMIN'] as readonly Role[],
  CAN_ADMIN: ['ADMIN'] as readonly Role[], // Admin-Bereich inkl. Rollenvergabe
} satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

const VALID_ROLES: ReadonlySet<string> = new Set<string>(ROLES);

// Whitelist für externen Input (Clerk-Metadata, DB-Strings) – ungültig → Least Privilege
export function parseRole(value: unknown): Role {
  return typeof value === 'string' && VALID_ROLES.has(value)
    ? (value as Role)
    : DEFAULT_ROLE;
}

export function roleHas(role: Role, permission: Permission): boolean {
  return PERMISSIONS[permission].includes(role);
}

// Typisiert user.publicMetadata.role in Clerk-Komponenten.
// Voraussetzung: `pnpm add -D @clerk/shared` in EXAKT der Version,
// die @clerk/nextjs nutzt (prüfen mit `pnpm why @clerk/shared`).
// Falls du die Augmentation nicht brauchst: diesen Block einfach löschen –
// die Typsicherheit zur Laufzeit kommt ohnehin aus parseRole().
declare module '@clerk/shared/types' {
  interface UserPublicMetadata {
    role?: Role;
  }
}