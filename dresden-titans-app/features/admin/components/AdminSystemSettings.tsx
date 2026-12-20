"use client";

import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Loader2, Save } from "lucide-react";
import { useUnsavedWarning } from "@/shared/hooks/useUnsavedWarning";
import { updateSystemSettings } from "@/features/admin/actions/admin-settings";
import { CATEGORIES } from "@/features/drills/validation";
import { CATEGORY_LABELS } from "@/features/drills/labels";
import { MAX_ANNOUNCEMENT, MAX_TEMPLATE, MAX_UPLOAD_MB, MIN_UPLOAD_MB, TEMPLATE_PLACEHOLDERS, type SystemSettingsInput } from "@/features/admin/validation";
import { FIELD, FOCUS } from "./styles";

export type SettingsValues = SystemSettingsInput;

// Reihenfolge im Formular: Der Fokus geht an das erste fehlerhafte Feld
const FIELD_ORDER = ["announcementText", "maxUploadSizeMB", "activeCategories", "emailTemplateApproved", "emailTemplateRejected", "emailTemplateRevision"];

const CHECKBOX = `mt-0.5 h-5 w-5 shrink-0 accent-primary ${FOCUS}`;
const SECTION = "rounded-2xl border border-neutral/60 bg-white p-4 shadow-sm md:p-6";
const TAP = "max-lg:min-h-11 pointer-coarse:min-h-11";
/** Innenabstand statt Höhe: So reicht die Trefferfläche rund um das Kästchen, das am linken Rand sitzt */
const CHECK_TAP = "max-lg:-mx-3 max-lg:p-3 pointer-coarse:-mx-3 pointer-coarse:p-3";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${SECTION} space-y-4`}>
      <h2 className="text-xl font-bold text-navy">{title}</h2>
      {children}
    </section>
  );
}

function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? <p id={id} className="mt-1.5 text-sm font-semibold text-red-600">{error}</p> : null;
}

export function AdminSystemSettings({ initial, initialSeenAt }: { initial: SettingsValues; initialSeenAt: string }) {
  const [values, setValues] = useState({ ...initial, maxUploadSizeMB: String(initial.maxUploadSizeMB) });
  const [saved, setSaved] = useState(values);
  const [seenAt, setSeenAt] = useState(initialSeenAt);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const isDirty = JSON.stringify(values) !== JSON.stringify(saved);
  useUnsavedWarning(isDirty);
  // Wer während des Speicherns weitertippt, hat schon wieder offene Änderungen
  const shown = message?.ok && isDirty ? null : message;

  function set<K extends keyof typeof values>(key: K, value: (typeof values)[K]) {
    setMessage(null); // „Gespeichert.“ gilt nicht mehr
    setValues((current) => ({ ...current, [key]: value }));
  }

  function toggleCategory(key: (typeof CATEGORIES)[number], checked: boolean) {
    set("activeCategories", checked ? CATEGORIES.filter((c) => c === key || values.activeCategories.includes(c)) : values.activeCategories.filter((c) => c !== key));
  }

  // onSubmit statt action: React setzt ein Formular mit action danach auf die alten Werte zurück
  function save(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const result = await updateSystemSettings({ ...values, maxUploadSizeMB: values.maxUploadSizeMB.trim() === "" ? NaN : Number(values.maxUploadSizeMB) }, seenAt).catch(() => null);
      if (result?.success) {
        setErrors({});
        setSaved(values);
        setSeenAt(result.savedAt);
        setMessage({ ok: true, text: "Gespeichert." });
        return;
      }
      const fieldErrors = result && !result.success ? (result.fieldErrors ?? {}) : {};
      setErrors(fieldErrors);
      setMessage({ ok: false, text: result?.error ?? "Speichern fehlgeschlagen. Bitte versuche es noch einmal." });
      const first = FIELD_ORDER.find((name) => fieldErrors[name]);
      if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    });
  }

  const text = (name: keyof typeof values, label: string, rows = 4) => (
    <div key={name}>
      <label htmlFor={name} className="block text-sm font-bold text-navy">{label}</label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        value={values[name] as string}
        onChange={(e) => set(name, e.target.value as never)}
        maxLength={MAX_TEMPLATE + 500}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        className={`${FIELD} font-mono`}
      />
      <FieldError id={`${name}-error`} error={errors[name]} />
    </div>
  );

  return (
    <form ref={formRef} onSubmit={save} noValidate className="space-y-6">
      <Section title="Wartungsmodus">
        <div>
          <label className={`flex items-start gap-3 ${CHECK_TAP}`}>
            <input type="checkbox" name="maintenanceMode" checked={values.maintenanceMode} onChange={(e) => set("maintenanceMode", e.target.checked)} aria-describedby="maintenance-hint" className={CHECKBOX} />
            <span>
              <span className="block text-sm font-bold text-navy">Wartungsmodus einschalten</span>
              <span id="maintenance-hint" className="block text-sm text-slate">Sperrt alle außer Admins.</span>
            </span>
          </label>
          <p role="status" className="text-sm font-semibold text-red-600">
            {values.maintenanceMode && !saved.maintenanceMode && "Beim Speichern werden alle Coaches sofort ausgesperrt."}
          </p>
        </div>
      </Section>

      <Section title="Ankündigung">
        <label className={`flex items-start gap-3 ${CHECK_TAP}`}>
          <input type="checkbox" name="announcementActive" checked={values.announcementActive} onChange={(e) => set("announcementActive", e.target.checked)} className={CHECKBOX} />
          <span className="text-sm font-bold text-navy">Ankündigung anzeigen</span>
        </label>
        <div>
          <label htmlFor="announcementText" className="block text-sm font-bold text-navy">Text</label>
          <input
            id="announcementText"
            name="announcementText"
            type="text"
            value={values.announcementText}
            onChange={(e) => set("announcementText", e.target.value)}
            maxLength={MAX_ANNOUNCEMENT + 100}
            aria-invalid={!!errors.announcementText}
            aria-describedby={`announcementText-hint${errors.announcementText ? " announcementText-error" : ""}`}
            className={FIELD}
          />
          <p id="announcementText-hint" className="mt-1.5 text-sm text-slate">Erscheint für alle angemeldeten User unter der Kopfzeile, im Wartungsmodus auch auf der Wartungsseite. Höchstens {MAX_ANNOUNCEMENT} Zeichen, nur Text.</p>
          <FieldError id="announcementText-error" error={errors.announcementText} />
        </div>
      </Section>

      <Section title="Einreichen">
        <div>
          <label htmlFor="maxUploadSizeMB" className="block text-sm font-bold text-navy">Upload-Limit für Videos (MB)</label>
          <input
            id="maxUploadSizeMB"
            name="maxUploadSizeMB"
            type="number"
            inputMode="numeric"
            min={MIN_UPLOAD_MB}
            max={MAX_UPLOAD_MB}
            step={1}
            value={values.maxUploadSizeMB}
            onChange={(e) => set("maxUploadSizeMB", e.target.value)}
            aria-invalid={!!errors.maxUploadSizeMB}
            aria-describedby={`maxUploadSizeMB-hint${errors.maxUploadSizeMB ? " maxUploadSizeMB-error" : ""}`}
            className={`${FIELD} max-w-40`}
          />
          <p id="maxUploadSizeMB-hint" className="mt-1.5 text-sm text-slate">{MIN_UPLOAD_MB} bis {MAX_UPLOAD_MB} MB.</p>
          <FieldError id="maxUploadSizeMB-error" error={errors.maxUploadSizeMB} />
        </div>

        <fieldset aria-describedby={`activeCategories-hint${errors.activeCategories ? " activeCategories-error" : ""}`}>
          <legend className="text-sm font-bold text-navy">Aktive Kategorien</legend>
          <p id="activeCategories-hint" className="mt-1 text-sm text-slate">Abgeschaltete stehen beim Einreichen und in den Filtern nicht zur Auswahl, vorhandene Drills bleiben sichtbar.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {CATEGORIES.map((key) => (
              <label key={key} className={`flex items-center gap-3 text-sm text-navy ${CHECK_TAP}`}>
                <input
                  type="checkbox"
                  name="activeCategories"
                  value={key}
                  checked={values.activeCategories.includes(key)}
                  onChange={(e) => toggleCategory(key, e.target.checked)}
                  aria-invalid={!!errors.activeCategories}
                  className={CHECKBOX}
                />
                {CATEGORY_LABELS[key]}
              </label>
            ))}
          </div>
          <FieldError id="activeCategories-error" error={errors.activeCategories} />
        </fieldset>
      </Section>

      <Section title="E-Mail-Vorlagen">
        <p className="text-sm text-slate">
          Platzhalter: <code className="text-primary">{TEMPLATE_PLACEHOLDERS.map((key) => `{{${key}}}`).join(", ")}</code>. Höchstens {MAX_TEMPLATE} Zeichen je Vorlage.
        </p>
        {text("emailTemplateApproved", "Freigabe")}
        {text("emailTemplateRejected", "Ablehnung")}
        {text("emailTemplateRevision", "Überarbeitung")}
      </Section>

      <div className="flex flex-wrap items-center justify-end gap-4">
        {/* Immer im Baum, sonst sagen Screenreader den neuen Text oft nicht an */}
        <p role="status" className={`text-sm font-semibold ${shown?.ok ? "text-navy" : "text-red-600"}`}>{shown?.text ?? (isDirty && <span className="text-slate">Nicht gespeicherte Änderungen</span>)}</p>
        <button type="submit" disabled={isPending} className={`flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 ${TAP} text-sm font-bold text-white hover:bg-navy disabled:opacity-50 ${FOCUS}`}>
          {isPending ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Speichern
        </button>
      </div>
    </form>
  );
}
