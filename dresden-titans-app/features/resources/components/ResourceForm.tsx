"use client";

import { useRef, useState } from "react";
import { getPdfUploadTarget } from "@/features/drills/actions/uploadFileToR2";
import { saveResource, type ResourceItem } from "@/features/resources/actions/resources";
import { CATEGORIES, CATEGORY_LABELS, KIND_LABELS, KINDS, PDF_MAX_BYTES, pdfFileError, RESOURCE_KINDS, RESOURCE_LIMITS, type Scope } from "@/features/resources/resources";
import { uploadFile } from "@/shared/lib/upload";
import { FormDialog } from "@/features/admin/components/FormDialog";
import { useReload } from "./fresh";
import { FIELD } from "@/features/admin/components/styles";

const LABEL = "block text-sm font-bold text-navy";
const UPLOAD_TIMEOUT_MS = 5 * 60_000;
/** Der Dialog ist schon zu, den Text sieht niemand */
const CANCELLED = { success: false as const, error: "Abgebrochen." };

interface ResourceFormProps {
  scope: Scope;
  /** Fehlt beim Anlegen */
  resource?: ResourceItem;
  onClosed: () => void;
}

/** Anlegen und Bearbeiten im Dialog. Link oder PDF-Upload. */
export function ResourceForm({ scope, resource, onClosed }: ResourceFormProps) {
  const reload = useReload();
  const [mode, setMode] = useState<"link" | "pdf">("link");
  // Scheitert nur das Speichern, soll der zweite Versuch das PDF nicht noch einmal hochladen
  const uploaded = useRef<{ key: string; url: string }>(null);
  // Abbrechen oder ESC während des Uploads: danach nichts mehr speichern
  const [closing] = useState(() => new AbortController());
  const kinds = scope === "masterclasses" ? KINDS.filter((kind) => kind === "CLINIC") : RESOURCE_KINDS;

  async function onSubmit(data: FormData) {
    const text = (name: string) => String(data.get(name) ?? "");
    let url = text("url");

    if (mode === "pdf") {
      const file = data.get("file");
      if (!(file instanceof File) || !file.size) return { success: false as const, error: "Bitte wähle ein PDF aus." };
      const fileError = pdfFileError(file);
      if (fileError) return { success: false as const, error: fileError };

      const key = `${file.name}:${file.size}:${file.lastModified}`;
      if (uploaded.current?.key !== key) {
        const target = await getPdfUploadTarget({ type: file.type, size: file.size });
        if (!target.success) return target;
        if (closing.signal.aborted) return CANCELLED;
        try {
          await uploadFile(target.target.uploadUrl, file, AbortSignal.any([closing.signal, AbortSignal.timeout(UPLOAD_TIMEOUT_MS)]));
        } catch (cause) {
          if (closing.signal.aborted) return CANCELLED;
          console.error("[ResourceForm] Upload:", cause);
          return { success: false as const, error: "Der Upload ist fehlgeschlagen. Prüfe deine Verbindung und versuche es erneut." };
        }
        uploaded.current = { key, url: target.target.fileUrl };
      }
      url = uploaded.current.url;
    }

    if (closing.signal.aborted) return CANCELLED;
    const result = await saveResource(resource?.id ?? null, {
      kind: text("kind") as ResourceItem["kind"],
      category: text("category") as ResourceItem["category"],
      title: text("title"),
      description: text("description"),
      source: text("source"),
      duration: text("duration"),
      url,
    });
    if (result.success) await reload();
    return result;
  }

  return (
    <FormDialog
      title={resource ? "Eintrag bearbeiten" : scope === "masterclasses" ? "Fortbildung hinzufügen" : "Eintrag hinzufügen"}
      submitLabel="Speichern"
      onSubmit={onSubmit}
      onClosed={() => {
        closing.abort();
        onClosed();
      }}
    >
      <label className={LABEL}>
        Art
        <select name="kind" defaultValue={resource?.kind ?? kinds[0]} className={FIELD}>
          {kinds.map((kind) => (
            <option key={kind} value={kind}>
              {KIND_LABELS[kind]}
            </option>
          ))}
        </select>
      </label>
      <label className={LABEL}>
        Kategorie
        <select name="category" defaultValue={resource?.category ?? CATEGORIES[0]} className={FIELD}>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_LABELS[category]}
            </option>
          ))}
        </select>
      </label>
      <label className={LABEL}>
        Titel
        <input name="title" autoComplete="off" enterKeyHint="next" required minLength={3} maxLength={RESOURCE_LIMITS.title} defaultValue={resource?.title} className={FIELD} />
      </label>
      <label className={LABEL}>
        Beschreibung (optional)
        <textarea name="description" rows={3} maxLength={RESOURCE_LIMITS.description} defaultValue={resource?.description ?? ""} className={FIELD} />
      </label>
      <label className={LABEL}>
        Referent, Autor oder Kanal (optional)
        <input name="source" autoComplete="off" enterKeyHint="next" maxLength={RESOURCE_LIMITS.source} defaultValue={resource?.source ?? ""} className={FIELD} />
      </label>
      <label className={LABEL}>
        Dauer in Minuten (optional)
        <input name="duration" type="number" inputMode="numeric" autoComplete="off" enterKeyHint="next" min={1} max={RESOURCE_LIMITS.duration} step={1} defaultValue={resource?.duration ?? ""} className={FIELD} />
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className={`${LABEL} mb-1`}>Inhalt</legend>
        <div className="flex gap-4 text-sm font-semibold text-navy">
          {(["link", "pdf"] as const).map((value) => (
            <label key={value} className="flex min-h-11 items-center gap-2">
              <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="size-4" />
              {value === "link" ? "Link" : "PDF hochladen"}
            </label>
          ))}
        </div>
        {mode === "link" ? (
          <label className={LABEL}>
            Adresse (https://…, bei Büchern optional)
            <input name="url" type="url" inputMode="url" autoComplete="off" enterKeyHint="done" maxLength={RESOURCE_LIMITS.url} defaultValue={resource?.url ?? ""} placeholder="https://" className={FIELD} />
          </label>
        ) : (
          <>
            <label className={LABEL}>
              PDF-Datei (max. {PDF_MAX_BYTES / 1024 / 1024} MB)
              <input name="file" type="file" accept="application/pdf" className={FIELD} />
            </label>
            <p className="text-sm text-slate">
              Hochgeladene PDFs kann jeder abrufen, der die Adresse kennt. Lade nichts Vertrauliches hoch, zum Beispiel keine Spielerdaten.
            </p>
          </>
        )}
      </fieldset>
    </FormDialog>
  );
}
