"use client";

import { useState, useTransition } from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import { Camera, KeyRound, Loader2 } from "lucide-react";
import { titansAppearance } from "@/features/auth/components/titansAppearance";
import { updateAvatar, updateProfile, type ProfileResult } from "@/features/profile/actions/profile";
import { AVATAR_ACCEPT, avatarError, TEAMS } from "@/features/profile/profile";

interface ProfileFormProps {
  firstName: string;
  lastName: string;
  email: string;
  imageUrl: string;
  roleLabel: string;
  team: string;
}

const LABEL = "block text-sm font-semibold text-slate mb-1.5";
const INPUT =
  "w-full min-h-11 px-4 py-2.5 text-base md:text-sm bg-ice/50 border border-neutral rounded-xl outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/40";

export function ProfileForm({ firstName, lastName, email, imageUrl, roleLabel, team }: ProfileFormProps) {
  const { user } = useUser();
  const { openUserProfile } = useClerk();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const run = (action: () => Promise<ProfileResult>, successText: string) => {
    setMessage(null);
    startTransition(async () => {
      try {
        const res = await action();
        // Name und Bild in Sidebar und Kopfzeile kommen aus der Clerk-Session
        if (res.success) await user?.reload();
        setMessage(res.success ? { ok: true, text: successText } : { ok: false, text: res.error });
      } catch {
        setMessage({ ok: false, text: "Verbindung fehlgeschlagen. Bitte versuche es erneut." });
      }
    });
  };

  const handleAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // dieselbe Datei lässt sich danach erneut wählen
    if (!file) return;
    const invalid = avatarError(file); // vor dem Upload, der Server prüft noch einmal
    if (invalid) return setMessage({ ok: false, text: invalid });

    const formData = new FormData();
    formData.set("avatar", file);
    run(() => updateAvatar(formData), "Profilbild gespeichert.");
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    run(() => updateProfile(formData), "Profil gespeichert.");
  };

  return (
    <section aria-labelledby="profile-heading" className="-mx-4 bg-white p-4 md:mx-0 md:rounded-2xl md:border md:border-neutral/60 md:p-6 md:shadow-sm">
      <h2 id="profile-heading" className="font-bold text-navy mb-6">Persönliche Daten</h2>

      <div className="flex items-center gap-4 mb-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- kleines Bild, kommt fertig von Clerk */}
        <img src={imageUrl} alt="Dein Profilbild" className="w-20 h-20 rounded-full object-cover border border-neutral/60" />
        <div>
          <label className="inline-flex min-h-11 items-center gap-2 px-4 py-2 border border-neutral rounded-xl text-sm font-bold text-navy cursor-pointer hover:bg-ice focus-within:ring-2 focus-within:ring-primary/40 has-disabled:opacity-60">
            <Camera size={16} /> Bild ändern
            <input type="file" accept={AVATAR_ACCEPT} onChange={handleAvatar} disabled={isPending} className="sr-only" />
          </label>
          <p className="text-xs text-slate mt-2">JPG, PNG oder WebP, höchstens 5 MB</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="firstName" className={LABEL}>Vorname</label>
            <input id="firstName" name="firstName" defaultValue={firstName} required maxLength={50} autoComplete="given-name" className={INPUT} />
          </div>
          <div>
            <label htmlFor="lastName" className={LABEL}>Nachname</label>
            <input id="lastName" name="lastName" defaultValue={lastName} maxLength={50} autoComplete="family-name" className={INPUT} />
          </div>
          <div>
            <label htmlFor="team" className={LABEL}>Team</label>
            <select id="team" name="team" defaultValue={team} className={INPUT}>
              <option value="">Kein Team</option>
              {TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <p className={LABEL}>Rolle</p>
            <p className="py-2.5 text-navy">{roleLabel}</p>
            <p className="text-xs text-slate">Deine Rolle ändert ein Admin.</p>
          </div>
        </div>

        <div>
          <p className={LABEL}>E-Mail</p>
          <p className="text-navy break-all">{email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 max-sm:[&>button]:w-full max-sm:[&>button]:justify-center">
          <button type="submit" disabled={isPending} className="min-h-11 px-5 py-2.5 bg-primary text-white font-bold text-sm rounded-xl hover:bg-navy disabled:opacity-60 flex items-center gap-2">
            {isPending && <Loader2 size={16} className="animate-spin" />} Speichern
          </button>
          {/* Passwörter laufen nur über Clerk: prüft das alte Passwort und beendet andere Sitzungen */}
          <button
            type="button"
            onClick={() => openUserProfile({ appearance: titansAppearance, __experimental_startPath: "/security" })}
            className="min-h-11 px-5 py-2.5 border border-neutral text-navy font-bold text-sm rounded-xl hover:bg-ice flex items-center gap-2"
          >
            <KeyRound size={16} /> Passwort ändern
          </button>
        </div>

        <p role="status" className={`text-sm ${message?.ok ? "text-emerald-700" : "text-red-600"}`}>{message?.text}</p>
      </form>
    </section>
  );
}
