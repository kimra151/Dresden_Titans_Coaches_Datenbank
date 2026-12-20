import { TEAMS } from "@/features/profile/profile";
import { ROLES, ROLE_LABELS, type Role } from "@/features/auth/roles";
import { FIELD } from "./styles";

/** Auswahl von Rolle und Team, beim Einladen und beim Bearbeiten */
export function AccessFields({ role, team, isSelf }: { role: Role; team: string; isSelf?: boolean }) {
  return (
    <>
      <label className="block text-sm font-bold">
        Rolle
        <select name="role" defaultValue={role} disabled={isSelf} className={`${FIELD} disabled:opacity-60`}>
          {ROLES.map((value) => (
            <option key={value} value={value}>
              {ROLE_LABELS[value]}
            </option>
          ))}
        </select>
        <span className="mt-1.5 block text-xs font-normal text-slate">
          {isSelf
            ? "Deine eigene Rolle kann nur ein anderer Admin ändern."
            : "Jugendcoaches können keine Drills einreichen. Headcoaches dürfen auch fremde Drills löschen, Admins dürfen alles."}
        </span>
      </label>
      <label className="block text-sm font-bold">
        Team
        <select name="team" defaultValue={team} className={FIELD}>
          <option value="">Kein Team</option>
          {TEAMS.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
