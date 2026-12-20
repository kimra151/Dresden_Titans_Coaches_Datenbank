"use client";

import { useOptimistic, useState, useTransition } from "react";
import { updateNotification } from "@/features/profile/actions/profile";
import { NOTIFICATIONS, type NotificationKey } from "@/features/profile/profile";

export function NotificationSettings({ settings, isAdmin }: { settings: Record<NotificationKey, boolean>; isAdmin: boolean }) {
  // Fällt bei einem Fehler von selbst auf den gespeicherten Stand zurück
  const [optimistic, setOptimistic] = useOptimistic(settings);
  const [, startTransition] = useTransition();
  const [error, setError] = useState("");

  const toggle = (key: NotificationKey, enabled: boolean) =>
    startTransition(async () => {
      setOptimistic({ ...optimistic, [key]: enabled });
      try {
        const res = await updateNotification(key, enabled);
        setError(res.success ? "" : res.error);
      } catch {
        setError("Verbindung fehlgeschlagen. Bitte versuche es erneut.");
      }
    });

  return (
    <section aria-labelledby="notifications-heading" className="-mx-4 bg-white p-4 md:mx-0 md:rounded-2xl md:border md:border-neutral/60 md:p-6 md:shadow-sm">
      <h2 id="notifications-heading" className="font-bold text-navy">Benachrichtigungen</h2>
      <p className="text-sm text-slate mt-1 mb-4">Wann möchtest du eine E-Mail bekommen?</p>

      <ul className="divide-y divide-neutral/40">
        {(Object.keys(NOTIFICATIONS) as NotificationKey[]).filter((key) => isAdmin || !("adminOnly" in NOTIFICATIONS[key])).map((key) => (
          <li key={key}><label className="-mx-3 flex min-h-11 items-start gap-3 px-3 py-3 cursor-pointer">
            <input
              type="checkbox"
              checked={optimistic[key]}
              onChange={(e) => toggle(key, e.target.checked)}
              className="mt-0.5 size-5 accent-primary shrink-0"
            />
            <span>
              <span className="block text-sm font-bold text-navy">{NOTIFICATIONS[key].label}</span>
              <span className="block text-sm text-slate">{NOTIFICATIONS[key].description}</span>
            </span>
          </label></li>
        ))}
      </ul>

      {error && <p role="alert" className="text-sm text-red-600 mt-4">{error}</p>}
    </section>
  );
}
