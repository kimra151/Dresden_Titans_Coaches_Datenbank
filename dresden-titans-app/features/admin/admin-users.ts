import { z } from "zod";
import type { UserStatus } from "@prisma/client"; // type-only → nichts im Bundle
import { TEAMS } from "@/features/profile/profile";
import { ROLES } from "@/features/auth/roles";

// Regeln der Seite /admin/users, gemeinsam für Oberfläche und Server

export const USERS_PER_PAGE = 25;
export const INVITE_DAYS = 7;
export const NO_TEAM = "none";

export const USER_STATUS_LABELS: Record<UserStatus, string> = { ACTIVE: "Aktiv", BANNED: "Deaktiviert" };

/** Adresszeile von /admin/users. Unbekannte Werte fallen weg. */
export const usersUrlSchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).catch(1),
  search: z.string().transform((text) => text.slice(0, 100).trim()).catch(""),
  role: z.enum(ROLES).optional().catch(undefined),
  team: z.enum([...TEAMS, NO_TEAM]).optional().catch(undefined),
  status: z.enum(["ACTIVE", "BANNED"]).optional().catch(undefined),
});

export type UserFilters = z.output<typeof usersUrlSchema>;

/** Gegenstück zu usersUrlSchema. Standardwerte fehlen, damit Links kurz bleiben. */
export function usersHref(filters: UserFilters): string {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.role) params.set("role", filters.role);
  if (filters.team) params.set("team", filters.team);
  if (filters.status) params.set("status", filters.status);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.size ? `/admin/users?${params}` : "/admin/users";
}

const roleAndTeam = {
  role: z.enum(ROLES, "Bitte wähle eine Rolle aus der Liste."),
  team: z.enum(["", ...TEAMS], "Bitte wähle ein Team aus der Liste."), // "" heißt: kein Team
};

export const userIdSchema = z.string().min(1).max(64);

export const userEditSchema = z.object({ id: userIdSchema, ...roleAndTeam });

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Bitte gib eine gültige E-Mail-Adresse ein.")),
  ...roleAndTeam,
});
