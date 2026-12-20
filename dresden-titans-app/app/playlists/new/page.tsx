"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Lock, Globe, Users } from "lucide-react";
import { FIELD, FOCUS_RING, OFFLINE, PRIMARY, SECONDARY } from "@/features/practice-plans/components/styles";
import { createPlaylist } from "@/features/playlists/actions/playlists";
import type { Visibility } from "@prisma/client";
import Link from "next/link";

const LABEL = "block text-sm font-semibold text-slate";

export default function NewPlaylistPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("PRIVATE");
  const [isLoading, startCreating] = useTransition();
  const [error, setError] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isLoading) return;

    setError("");
    // Bleibt gesperrt, bis die Liste da ist, sonst legt ein zweiter Tipp eine zweite Playlist an
    startCreating(async () => {
      const result = await createPlaylist(title.trim(), visibility, description.trim() || undefined).catch(() => OFFLINE);
      if (result.success) router.push("/playlists");
      else setError(result.error);
    });
  };

  const visOptions = [
    { value: "PRIVATE" as Visibility, label: "Privat", icon: <Lock size={16} aria-hidden />, desc: "Nur du kannst diese Playlist sehen" },
    { value: "TEAM" as Visibility, label: "Team", icon: <Users size={16} aria-hidden />, desc: "Für Coaches mit demselben Team sichtbar" },
    { value: "PUBLIC" as Visibility, label: "Öffentlich", icon: <Globe size={16} aria-hidden />, desc: "Für alle Coaches sichtbar" },
  ];

  return (
    <div className="mx-auto max-w-xl pb-16">
      {/* Unter lg zeigt die Top-Bar schon „Zurück“ */}
      <Link
        href="/playlists"
        className={`mb-6 mt-2 hidden items-center gap-2 rounded text-sm font-semibold text-slate transition-colors hover:text-primary lg:inline-flex ${FOCUS_RING}`}
      >
        <ArrowLeft size={16} aria-hidden /> Zurück zu Playlists
      </Link>

      <form onSubmit={handleSubmit} className="-mx-4 space-y-5 bg-white px-4 pt-5 md:mx-0 md:rounded-2xl md:border md:border-neutral/60 md:p-8">
        <div>
          <h1 className="font-montserrat text-xl font-bold text-navy md:text-3xl">Neue Playlist erstellen</h1>
          <p className="mt-1 text-sm text-slate">Organisiere deine Drills in thematischen Sammlungen.</p>
        </div>

        <label className={LABEL}>
          Titel
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="z. B. U14 Warm-Up Games"
            className={`mt-1 ${FIELD}`}
            maxLength={60}
            required
            autoComplete="off"
          />
        </label>

        <label className={LABEL}>
          Beschreibung (optional)
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Was ist der Fokus dieser Playlist?"
            rows={4}
            className={`mt-1 resize-none ${FIELD}`}
            maxLength={200}
          />
        </label>

        <fieldset>
          <legend className={LABEL}>Sichtbarkeit</legend>
          <div className="mt-1 space-y-2">
            {visOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setVisibility(opt.value)}
                aria-pressed={visibility === opt.value}
                className={`flex min-h-11 w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${FOCUS_RING} ${
                  visibility === opt.value ? "border-primary bg-ice" : "border-neutral bg-white hover:bg-ice"
                }`}
              >
                <span className={visibility === opt.value ? "text-primary" : "text-slate"}>{opt.icon}</span>
                <span>
                  <span className="block text-base font-bold text-navy md:text-sm">{opt.label}</span>
                  <span className="block text-sm text-slate">{opt.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        {/* Unter md fest über der Bottom Navigation, damit der Knopf ohne Scrollen erreichbar ist */}
        <div className="sticky bottom-[var(--spacing-bottomnav)] -mx-4 flex gap-2 border-t border-neutral/40 bg-white px-4 py-3 md:static md:mx-0 md:border-0 md:p-0">
          <button type="submit" disabled={!title.trim() || isLoading} className={`${PRIMARY} max-md:flex-1`}>
            {isLoading && <Loader2 size={16} className="animate-spin" aria-hidden />}
            Playlist erstellen
          </button>
          <Link href="/playlists" className={SECONDARY}>
            Abbrechen
          </Link>
        </div>
      </form>
    </div>
  );
}
