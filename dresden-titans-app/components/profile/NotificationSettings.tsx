"use client";

import { useOptimistic, useState, useTransition } from "react";
import { updateNotification } from "@/lib/actions/profile";
import { NOTIFICATIONS, type NotificationKey } from "@/lib/profile";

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
    <section aria-labelledby="notifications-heading" className="bg-white rounded-2xl border border-neutral/60 shadow-sm p-6">
      <h2 id="notifications-heading" className="font-bold text-navy">Benachrichtigungen</h2>
      <p className="text-sm text-slate mt-1 mb-4">Wann möchtest du eine E-Mail bekommen?</p>

      <div className="space-y-4">
        {(Object.keys(NOTIFICATIONS) as NotificationKey[]).filter((key) => isAdmin || !("adminOnly" in NOTIFICATIONS[key])).map((key) => (
          <label key={key} className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={optimistic[key]}
              onChange={(e) => toggle(key, e.target.checked)}
              className="mt-0.5 w-5 h-5 accent-primary shrink-0"
            />
            <span>
              <span className="block text-sm font-bold text-navy">{NOTIFICATIONS[key].label}</span>
              <span className="block text-sm text-slate">{NOTIFICATIONS[key].description}</span>
            </span>
          </label>
        ))}
      </div>

      {error && <p role="alert" className="text-sm text-red-600 mt-4">{error}</p>}
    </section>
  );
}
