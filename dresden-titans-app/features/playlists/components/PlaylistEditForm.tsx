"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import { updatePlaylist } from "@/features/playlists/actions/playlists";
import { FIELD, OFFLINE, PRIMARY, SECONDARY } from "@/features/practice-plans/components/styles";

export function PlaylistEditForm({
  playlist,
  onClose,
}: {
  playlist: { id: string; title: string; description: string | null };
  onClose: () => void;
}) {
  const [isSaving, startSaving] = useTransition();
  const [error, setError] = useState("");

  // onSubmit statt action: React würde die Felder sonst auch nach einem Fehler leeren
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    startSaving(async () => {
      const result = await updatePlaylist(playlist.id, {
        title: String(data.get("title")),
        description: String(data.get("description")),
      }).catch(() => OFFLINE);
      if (result.success) onClose();
      else setError(result.error);
    });
  }

  return (
    <form
      onSubmit={save}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !isSaving) onClose();
      }}
      className="max-w-2xl space-y-3 rounded-2xl border border-neutral/60 bg-white p-4"
    >
      <label className="block text-xs font-bold text-slate">
        Titel
        <input
          name="title"
          defaultValue={playlist.title}
          required
          maxLength={100}
          autoFocus
          autoComplete="off"
          className={`mt-1 font-semibold text-navy ${FIELD}`}
        />
      </label>
      <label className="block text-xs font-bold text-slate">
        Beschreibung (optional)
        <textarea
          name="description"
          defaultValue={playlist.description ?? ""}
          maxLength={500}
          rows={3}
          className={`mt-1 font-normal text-navy ${FIELD}`}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={isSaving} className={PRIMARY}>
          {isSaving && (
            <Loader2 size={16} className="animate-spin" aria-hidden />
          )}
          Speichern
        </button>
        <button
          type="button"
          onClick={onClose}
          disabled={isSaving}
          className={SECONDARY}
        >
          <X size={16} aria-hidden /> Abbrechen
        </button>
      </div>
    </form>
  );
}
