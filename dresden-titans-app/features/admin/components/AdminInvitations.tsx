"use client";

import { useRef, useState, useTransition } from "react";
import { UserPlus } from "lucide-react";
import { inviteUser, revokeInvitation, type getInvitations } from "@/features/admin/actions/admin-users";
import { INVITE_DAYS } from "@/features/admin/admin-users";
import { ROLE_LABELS } from "@/features/auth/roles";
import { AccessFields } from "./AccessFields";
import { FormDialog, OFFLINE } from "./FormDialog";
import { FIELD, FOCUS, TOUCH } from "./styles";

const dateFormat = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeZone: "Europe/Berlin" });

/** Knopf "Coach einladen" und die Einladungen, die noch niemand angenommen hat */
export function AdminInvitations({ result }: { result: Awaited<ReturnType<typeof getInvitations>> }) {
  const [isInviting, setIsInviting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);
  const noticeRef = useRef<HTMLParagraphElement>(null);

  function revoke(id: string, email: string) {
    if (isPending) return;
    startTransition(async () => {
      const revoked = await revokeInvitation(id).catch(() => ({ success: false as const, error: OFFLINE }));
      setNotice(
        revoked.success
          ? { text: `Einladung an ${email} zurückgezogen.` }
          : { text: revoked.error, isError: true },
      );
      noticeRef.current?.focus(); // der angeklickte Knopf verschwindet mit der Zeile
    });
  }

  return (
    <section aria-label="Einladungen" aria-busy={isPending} className="mb-6">
      <button
        type="button"
        onClick={() => setIsInviting(true)}
        className={`flex items-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-primary ${TOUCH} ${FOCUS}`}
      >
        <UserPlus size={16} aria-hidden /> Coach einladen
      </button>

      <p
        ref={noticeRef}
        tabIndex={-1}
        role="status"
        className={`mt-3 text-sm font-semibold outline-none empty:hidden ${notice?.isError ? "text-red-700" : "text-navy"}`}
      >
        {notice?.text}
      </p>

      {!result.success ? (
        <p className="mt-3 text-sm font-semibold text-red-700">{result.error}</p>
      ) : (
        result.invitations.length > 0 && (
          <details className="mt-3 rounded-2xl border border-neutral/60 bg-white shadow-sm">
            <summary className={`cursor-pointer rounded-2xl px-4 py-3 text-sm font-bold text-navy ${FOCUS}`}>
              Offene Einladungen ({result.invitations.length})
            </summary>
            <ul>
              {result.invitations.map(({ id, email, role, team, sentAt }) => (
                <li
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-neutral/40 px-4 py-2"
                >
                  <div className="min-w-0 text-sm">
                    <span className="block break-all font-bold text-navy">{email}</span>
                    <span className="text-xs text-slate">
                      {[ROLE_LABELS[role], team, `eingeladen am ${dateFormat.format(sentAt)}`].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => revoke(id, email)}
                    aria-label={`Einladung an ${email} zurückziehen`}
                    className={`rounded-lg px-3 py-2.5 text-sm font-bold text-red-700 hover:bg-red-50 ${TOUCH} ${FOCUS}`}
                  >
                    Zurückziehen
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )
      )}

      {isInviting && (
        <FormDialog
          title="Coach einladen"
          submitLabel="Einladung senden"
          onClosed={() => setIsInviting(false)}
          onSubmit={async (data) => {
            // Der Server prüft die Werte, auch die der Auswahlfelder
            const input = Object.fromEntries(data) as Parameters<typeof inviteUser>[0];
            const invited = await inviteUser(input);
            if (invited.success) setNotice({ text: `Einladung an ${input.email} verschickt.` });
            return invited;
          }}
        >
          <label className="block text-sm font-bold">
            E-Mail-Adresse
            <input
              name="email"
              type="email"
              inputMode="email"
              enterKeyHint="next"
              autoCapitalize="none"
              spellCheck={false}
              required
              autoComplete="off"
              className={FIELD}
            />
          </label>
          <AccessFields role="COACH" team="" />
          <p className="text-xs text-slate">Der Link in der E-Mail gilt {INVITE_DAYS} Tage.</p>
        </FormDialog>
      )}
    </section>
  );
}
