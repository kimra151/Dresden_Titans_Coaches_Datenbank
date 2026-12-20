"use client";

import { NO_TEAM, USER_STATUS_LABELS, usersHref, usersUrlSchema, type UserFilters } from "@/features/admin/admin-users";
import { TEAMS } from "@/features/profile/profile";
import { ROLE_LABELS } from "@/features/auth/roles";
import { AdminFilters } from "./AdminFilters";

const SELECTS = [
  { name: "role", allLabel: "Alle Rollen", options: Object.entries(ROLE_LABELS) },
  {
    name: "team",
    allLabel: "Alle Teams",
    options: [...TEAMS.map((team) => [team, team] as const), [NO_TEAM, "Ohne Team"] as const],
  },
  { name: "status", allLabel: "Alle Status", options: Object.entries(USER_STATUS_LABELS) },
] as const;

export function AdminUserFilters({ active, total }: { active: UserFilters; total: number }) {
  return (
    <AdminFilters
      label="Coaches filtern"
      searchLabel="Nach Name oder E-Mail suchen"
      placeholder="Name oder E-Mail…"
      active={active}
      count={total === 1 ? "1 Coach" : `${total} Coaches`}
      selects={SELECTS}
      parse={usersUrlSchema.parse}
      toHref={usersHref}
    />
  );
}
