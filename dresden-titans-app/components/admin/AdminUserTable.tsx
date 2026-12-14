"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Ban, Pencil, ShieldCheck } from "lucide-react";
import { setUserActive, updateUserAccess, type getAdminUsers } from "@/lib/actions/admin-users";
import { contentHref, contentUrlSchema } from "@/lib/admin-content";
import { USER_STATUS_LABELS } from "@/lib/admin-users";
import { ROLE_LABELS } from "@/lib/roles";
import { AccessFields } from "./AccessFields";
import { FormDialog, OFFLINE } from "./FormDialog";
import { FOCUS, ICON_BUTTON } from "./styles";

type AdminUser = Extract<Awaited<ReturnType<typeof getAdminUsers>>, { success: true }>["users"][number];

const dateFormat = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeZone: "Europe/Berlin" });

export function AdminUserTable({ users }: { users: AdminUser[] }) {
  const [isPending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [deactivating, setDeactivating] = useState<AdminUser | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  function activate(user: AdminUser) {
    if (isPending) return;
    startTransition(async () => {
      const result = await setUserActive(user.id, true).catch(() => ({ success: false as const, error: OFFLINE }));
      setNotice(
        result.success ? { text: `${user.name} kann sich wieder anmelden.` } : { text: result.error, isError: true },
      );
      noticeRef.current?.focus(); // mit dem Filter "Deaktiviert" verschwindet die Zeile samt Knopf
    });
  }

  return (
    <section aria-label="Coaches" aria-busy={isPending} className="rounded-2xl border border-neutral/60 bg-white shadow-sm">
      {/* role=status liegt immer im Dokument, sonst lesen Screenreader die erste Meldung nicht vor */}
      <div ref={noticeRef} tabIndex={-1} role="status" className="outline-none">
        {notice && (
          <p
            className={`rounded-t-2xl border-b border-neutral/60 px-4 py-3 text-sm font-semibold ${
              notice.isError ? "bg-red-50 text-red-700" : "bg-ice/60 text-navy"
            }`}
          >
            {notice.text}
          </p>
        )}
      </div>

      {users.length === 0 ? (
        <p className="px-6 py-16 text-center text-sm text-slate">Keine Coaches gefunden.</p>
      ) : (
        // relative: Sonst ragt der unsichtbare Text der letzten Spalte aus dem Scrollbereich
        <div className="relative overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral/60 bg-ice/50 text-slate">
              <tr>
                <th scope="col" className="p-3">Coach</th>
                <th scope="col" className="p-3">Rolle</th>
                <th scope="col" className="hidden p-3 sm:table-cell">Team</th>
                <th scope="col" className="hidden p-3 md:table-cell">Drills</th>
                <th scope="col" className="hidden p-3 lg:table-cell">Zuletzt aktiv</th>
                <th scope="col" className="hidden p-3 sm:table-cell">Status</th>
                <th scope="col" className="p-3">
                  <span className="sr-only">Aktionen</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-neutral/40 last:border-0 hover:bg-ice/20">
                  <td className="p-3">
                    <span className="break-words font-bold text-navy">{user.name}</span>
                    {user.isSelf && <span className="text-xs text-slate"> (du)</span>}
                    <span className="block break-all text-xs text-slate">{user.email ?? "Keine E-Mail"}</span>
                    {/* Auf dem Handy fehlen die Spalten Team und Status */}
                    <span className="block text-xs text-slate sm:hidden">
                      {user.team ?? "Kein Team"}
                      {user.status === "BANNED" && <b className="text-red-700"> · {USER_STATUS_LABELS.BANNED}</b>}
                    </span>
                  </td>
                  <td className="p-3 text-slate">{ROLE_LABELS[user.role]}</td>
                  <td className="hidden p-3 text-slate sm:table-cell">{user.team ?? "–"}</td>
                  <td className="hidden p-3 tabular-nums text-slate md:table-cell">
                    {user.drills > 0 ? (
                      <Link
                        href={contentHref(contentUrlSchema.parse({ search: user.name }))}
                        aria-label={`${user.drills} Drills von ${user.name} ansehen`}
                        className={`rounded font-bold text-primary hover:text-navy ${FOCUS}`}
                      >
                        {user.drills}
                      </Link>
                    ) : (
                      0
                    )}
                  </td>
                  <td className="hidden whitespace-nowrap p-3 text-slate lg:table-cell">
                    {user.lastLoginAt ? dateFormat.format(user.lastLoginAt) : "–"}
                  </td>
                  <td className="hidden p-3 sm:table-cell">
                    <span
                      className={`rounded-lg px-2 py-1.5 text-xs font-bold ${
                        user.status === "ACTIVE" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
                      }`}
                    >
                      {USER_STATUS_LABELS[user.status]}
                    </span>
                  </td>
                  <td className="p-1.5">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setEditing(user)}
                        aria-label={`Rolle und Team von ${user.name} ändern`}
                        className={ICON_BUTTON}
                      >
                        <Pencil size={16} aria-hidden />
                      </button>
                      {/* Sich selbst aussperren geht nicht, der Platz bleibt für die Ausrichtung */}
                      {user.isSelf ? (
                        <span className="w-9" />
                      ) : user.status === "ACTIVE" ? (
                        <button
                          type="button"
                          onClick={() => setDeactivating(user)}
                          aria-label={`${user.name} deaktivieren`}
                          className={ICON_BUTTON}
                        >
                          <Ban size={16} aria-hidden />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => activate(user)}
                          aria-label={`${user.name} wieder aktivieren`}
                          className={ICON_BUTTON}
                        >
                          <ShieldCheck size={16} aria-hidden />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <FormDialog
          title={editing.name}
          submitLabel="Speichern"
          onClosed={() => setEditing(null)}
          onSubmit={async (data) => {
            // Das gesperrte Feld der eigenen Rolle fehlt in den Formulardaten.
            // Der Server prüft die Werte, auch die der Auswahlfelder.
            const input = { id: editing.id, role: editing.role, ...Object.fromEntries(data) };
            const result = await updateUserAccess(input as Parameters<typeof updateUserAccess>[0]);
            if (result.success) setNotice({ text: `Rolle und Team von ${editing.name} gespeichert.` });
            return result;
          }}
        >
          <AccessFields role={editing.role} team={editing.team ?? ""} isSelf={editing.isSelf} />
        </FormDialog>
      )}

      {deactivating && (
        <FormDialog
          title={`${deactivating.name} deaktivieren?`}
          submitLabel="Deaktivieren"
          onClosed={() => setDeactivating(null)}
          onSubmit={async () => {
            const result = await setUserActive(deactivating.id, false);
            if (result.success) setNotice({ text: `${deactivating.name} ist abgemeldet und deaktiviert.` });
            return result;
          }}
        >
          <p className="text-sm text-slate">
            Der Coach wird überall abgemeldet und kann sich nicht mehr anmelden. Drills, Playlists und Trainingspläne
            bleiben erhalten. Du kannst das jederzeit rückgängig machen.
          </p>
        </FormDialog>
      )}
    </section>
  );
}
