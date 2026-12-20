import { z } from 'zod';

export const TEAMS = ['U6', 'U8', 'U10', 'U12', 'U14', 'U16', 'U19', 'NBBL', 'Herren'] as const;

/** Team aus den Clerk-Metadaten; alles außerhalb der Liste gilt als kein Team */
export function parseTeam(value: unknown): string | null {
  return TEAMS.find((team) => team === value) ?? null;
}

/** E-Mail-Benachrichtigungen, die jeder für sich abschalten kann. Ohne Angabe sind sie an. */
export const NOTIFICATIONS = {
  drillApproved: {
    label: 'Drill freigegeben',
    description: 'Wenn dein eingereichter Drill im Vault erscheint.',
  },
  drillFeedback: {
    label: 'Rückmeldung zu einem Drill',
    description: 'Wenn du einen Drill überarbeiten sollst oder er abgelehnt wurde.',
  },
  drillSubmitted: {
    label: 'Neue Einreichung',
    description: 'Wenn ein Coach einen Drill einreicht oder überarbeitet hat.',
    adminOnly: true,
  },
} as const;

export type NotificationKey = keyof typeof NOTIFICATIONS;

// Kein Feld für die Rolle: Die vergeben nur Admins (updateUserAccess).
export const profileSchema = z.object({
  firstName: z.string().trim().min(1, 'Bitte gib deinen Vornamen ein.').max(50, 'Der Vorname ist zu lang.'),
  lastName: z.string().trim().max(50, 'Der Nachname ist zu lang.'),
  team: z.enum(['', ...TEAMS], 'Bitte wähle ein Team aus der Liste.'),
});

const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const AVATAR_ACCEPT = AVATAR_TYPES.join(',');

/** Fehlermeldung oder null, wenn das Bild in Ordnung ist */
export function avatarError(file: unknown): string | null {
  if (!(file instanceof File) || file.size === 0) return 'Bitte wähle ein Bild aus.';
  if (!AVATAR_TYPES.includes(file.type)) return 'Erlaubt sind JPG, PNG und WebP.';
  if (file.size > 5 * 1024 * 1024) return 'Das Bild darf höchstens 5 MB groß sein.';
  return null;
}

/** Liest die Einstellungen aus den Clerk-Metadaten; nur ein ausdrückliches `false` schaltet ab */
export function parseNotifications(value: unknown): Record<NotificationKey, boolean> {
  const stored = (value ?? {}) as Partial<Record<NotificationKey, unknown>>;
  return {
    drillApproved: stored.drillApproved !== false,
    drillFeedback: stored.drillFeedback !== false,
    drillSubmitted: stored.drillSubmitted !== false,
  };
}
