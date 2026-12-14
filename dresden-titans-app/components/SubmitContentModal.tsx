"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { AlertCircle, Ban, CheckCircle2, Clock, FileVideo, Plus, Swords, Target, Trash2, UploadCloud, Users, X } from "lucide-react";
import { createDrill, resubmitDrill } from "@/lib/actions/drills";
import { getUploadTargets } from "@/lib/actions/uploadFileToR2";
import type { Drill } from "@/lib/types/drill";
import { checkDrillForm, drillToForm, EMPTY_DRILL_FORM, type DrillForm, type DrillFormData, type DrillFormErrors } from "@/lib/drill-form";
import { createPoster } from "@/lib/video-poster";
import { ALL_SUBCATEGORIES, CATEGORY_LABELS, LEVEL_LABELS } from "@/lib/utils/labels";
import { DRILL_LIMITS, VIDEO_TYPES, videoFileError } from "@/lib/validations/drill";
import { useAppSettings } from "@/components/AppSettingsContext";
import { LevelBadge } from "@/components/drills/DrillCardParts";
import { DrillTabs, InfoBox, MetaBadge } from "@/components/drills/DrillDetailModal";
import { CustomVideoPlayer } from "@/components/video/CustomVideoPlayer";

const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";
const LABEL = "block text-sm font-bold text-navy";
const INPUT =
  "w-full rounded-xl border border-neutral bg-slate-50 px-4 py-3 text-base text-navy outline-none transition-colors placeholder:text-slate/70 focus:border-primary focus:bg-white focus:ring-[3px] focus:ring-primary/20 aria-invalid:border-red-500 aria-invalid:focus:ring-red-200 md:text-sm";
const PRIMARY = `rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-navy ${FOCUS_RING}`;
const SECONDARY = `rounded-xl px-4 py-3 text-sm font-semibold text-slate transition-colors hover:bg-ice hover:text-navy ${FOCUS_RING}`;

const STEPS: { title: string; fields: (keyof DrillForm)[] }[] = [
  { title: "Grundlagen", fields: ["title", "category", "level", "subcategories", "duration", "players"] },
  { title: "Inhalt", fields: ["objective", "execution", "keyPoints", "mistakes", "constraints"] },
  { title: "Vorschau", fields: [] },
];
const PREVIEW = STEPS.length - 1;

interface Video {
  file?: File; // fehlt beim Überarbeiten, solange das bisherige Video bleibt
  previewUrl: string; // zeigt auf die lokale Datei, sonst auf R2
  uploaded?: { videoUrl: string; posterImage: string | null }; // gesetzt, sobald die Dateien auf R2 liegen
}

/** Mit XMLHttpRequest, weil fetch keinen Fortschritt beim Hochladen meldet */
function uploadFile(url: string, file: Blob, signal: AbortSignal, onProgress?: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    request.setRequestHeader("Content-Type", file.type);
    request.upload.onprogress = ({ loaded, total }) => onProgress?.(Math.floor((loaded / total) * 100));
    request.onload = () =>
      request.status >= 200 && request.status < 300 ? resolve() : reject(new Error(`Upload: HTTP ${request.status}`));
    request.onerror = () => reject(new Error("Upload: keine Verbindung"));
    request.onabort = () => reject(signal.reason);
    signal.addEventListener("abort", () => request.abort(), { once: true });
    request.send(file);
  });
}

interface SubmitContentModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Überarbeiten statt neu einreichen: der Drill und was der Admin dazu geschrieben hat */
  revision?: { drill: Drill; feedback: string | null };
  /** Erneut eingereicht und Fenster geschlossen */
  onResubmitted?: () => void;
}

function savedVideo({ videoUrl, posterImage }: Drill): Video | null {
  return videoUrl ? { previewUrl: videoUrl, uploaded: { videoUrl, posterImage } } : null;
}

/** Drill einreichen in drei Schritten. Geschlossen bleiben die Eingaben erhalten, solange die Komponente im Baum steht. */
export default function SubmitContentModal({ isOpen, onClose, revision, onResubmitted }: SubmitContentModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const upload = useRef<AbortController>(null);
  const { maxVideoMB } = useAppSettings();
  const formId = useId();
  const titleId = useId();

  const [form, setForm] = useState(() => (revision ? drillToForm(revision.drill) : EMPTY_DRILL_FORM));
  const [video, setVideo] = useState(() => (revision ? savedVideo(revision.drill) : null));
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<DrillFormErrors & { video?: string }>({});
  const [submitError, setSubmitError] = useState("");
  const [progress, setProgress] = useState<number | null>(null); // Prozent, null = es wird nichts gesendet
  const [isDone, setIsDone] = useState(false);
  const isSending = progress !== null;

  useLayoutEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    dialog?.showModal();
    headingRef.current?.focus(); // sonst bekäme ihn der Schließen-Knopf
    return () => dialog?.close();
  }, [isOpen]);

  // Neuladen oder Tab schließen würde den Upload abbrechen
  useEffect(() => {
    if (!isSending) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isSending]);

  // Der Effekt oben schließt den Dialog, sobald isOpen false ist
  function close() {
    if (isDone && revision) onResubmitted?.();
    else if (isDone) reset();
    onClose();
  }

  function reset() {
    if (video) URL.revokeObjectURL(video.previewUrl);
    setVideo(null);
    setForm(EMPTY_DRILL_FORM);
    setStep(0);
    setErrors({});
    setSubmitError("");
    setIsDone(false);
  }

  /** Ändert die Ansicht und setzt den Fokus auf die neue Überschrift, sonst ginge er verloren */
  function show(change: () => void) {
    flushSync(change);
    headingRef.current?.focus();
  }

  function goTo(next: number) {
    show(() => {
      setStep(next);
      setErrors({});
      setSubmitError("");
    });
  }

  function set<K extends keyof DrillForm>(field: K, value: DrillForm[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function selectFile(file: File | undefined) {
    if (!file) return;
    const error = videoFileError(file, maxVideoMB) ?? undefined;
    setErrors((current) => ({ ...current, video: error }));
    if (error) return;
    if (video) URL.revokeObjectURL(video.previewUrl);
    setVideo({ file, previewUrl: URL.createObjectURL(file) });
  }

  function handleNext(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const { fields } = STEPS[step];
    const found: typeof errors = Object.fromEntries(
      Object.entries(checkDrillForm(form).errors).filter(([field]) => fields.includes(field as keyof DrillForm))
    );
    if (step === 0 && !video) found.video = errors.video ?? "Bitte wähle ein Video aus.";

    if (Object.keys(found).length === 0) return goTo(step + 1);
    flushSync(() => setErrors(found));
    formElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }

  async function handleSubmit() {
    const { data } = checkDrillForm(form);
    if (!data || !video || isSending) return; // ohne gültige Eingaben kommt niemand bis zur Vorschau

    const controller = new AbortController();
    upload.current = controller;
    // Der Knopf „Einreichen“ verschwindet gleich, der Fokus soll im Dialog bleiben
    show(() => {
      setSubmitError("");
      setProgress(video.uploaded ? 100 : 0);
    });

    let error = "";
    try {
      let uploaded = video.uploaded;
      const { file } = video;
      if (!uploaded && file) {
        const poster = await createPoster(video.previewUrl);
        controller.signal.throwIfAborted();
        const targets = await getUploadTargets(
          { type: file.type, size: file.size },
          poster && { type: poster.type, size: poster.size }
        );
        controller.signal.throwIfAborted();
        if (targets.success) {
          // Scheitert nur das Bild, geht der Drill ohne Bild raus.
          const [posterImage] = await Promise.all([
            poster && targets.poster
              ? uploadFile(targets.poster.uploadUrl, poster, controller.signal).then(
                  () => targets.poster!.fileUrl,
                  () => null
                )
              : null,
            uploadFile(targets.video.uploadUrl, file, controller.signal, setProgress),
          ]);
          uploaded = { videoUrl: targets.video.fileUrl, posterImage };
          // Merken: Scheitert nur das Speichern, muss das Video nicht noch einmal hoch
          setVideo({ ...video, uploaded });
          setProgress(100);
        } else {
          error = targets.error;
        }
      }
      if (uploaded) {
        const input = { ...data, ...uploaded };
        const result = await (revision ? resubmitDrill(revision.drill.id, input) : createDrill(input));
        if (!result.success) error = result.error;
      }
    } catch (cause) {
      if (controller.signal.aborted) {
        error = "Upload abgebrochen. Deine Eingaben sind noch da.";
      } else {
        console.error("[SubmitContentModal] Einreichen:", cause);
        error = "Das hat nicht geklappt. Prüfe deine Verbindung und versuche es erneut. Deine Eingaben sind noch da.";
      }
    }

    show(() => {
      setProgress(null);
      setSubmitError(error);
      setIsDone(!error);
    });
  }

  const preview = step === PREVIEW && !isDone ? checkDrillForm(form).data : null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      closedby={isSending ? "none" : "closerequest"}
      onCancel={(event) => {
        // Für Browser ohne closedby. Auch die Dateiauswahl meldet cancel, die geht uns nichts an.
        if (isSending && event.target === event.currentTarget) event.preventDefault();
      }}
      onClose={() => {
        // Für ESC. Der Browser meldet close verspätet: Ist der Dialog schon wieder offen, gilt es nicht mehr.
        if (dialogRef.current?.open === false) close();
      }}
      // Neben dem Feld losgelassen, würde der Browser das Video öffnen und die App verlassen
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => event.preventDefault()}
      className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-hidden rounded-3xl bg-white text-navy shadow-2xl backdrop:bg-navy/60 backdrop:backdrop-blur-sm"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral/60 py-3 pl-5 pr-3 sm:pl-8">
          <h2 id={titleId} className="font-montserrat text-lg font-bold">
            {revision ? "Drill überarbeiten" : "Drill einreichen"}
          </h2>
          <button
            type="button"
            onClick={close}
            disabled={isSending}
            aria-label="Schließen"
            className={`rounded-full p-2.5 text-slate transition-colors hover:bg-ice hover:text-navy disabled:invisible ${FOCUS_RING}`}
          >
            <X size={20} aria-hidden />
          </button>
        </header>

        {isDone ? (
          <div className="flex flex-col items-center gap-4 overflow-y-auto px-5 py-12 text-center sm:px-8">
            <CheckCircle2 size={48} className="text-emerald-600" aria-hidden />
            <h3 ref={headingRef} tabIndex={-1} className="text-xl font-bold outline-none">
              Danke, dein Drill ist {revision && "erneut "}eingereicht
            </h3>
            <p className="max-w-md text-sm leading-relaxed text-slate">
              Nach der Prüfung erscheint er in der Bibliothek. Den Stand und Rückmeldungen siehst du in deinem Profil.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {revision ? (
                <button type="button" onClick={close} className={PRIMARY}>
                  Fertig
                </button>
              ) : (
                <>
                  <button type="button" onClick={() => show(reset)} className={SECONDARY}>
                    Weiteren Drill einreichen
                  </button>
                  <Link href="/profile" onClick={close} className={PRIMARY}>
                    Meine Einreichungen
                  </Link>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* key: Jeder Schritt beginnt oben */}
            <div key={step} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-8">
              <div aria-hidden className="mb-4 flex gap-1.5">
                {STEPS.map(({ title }, index) => (
                  <span key={title} className={`h-1 flex-1 rounded-full ${index <= step ? "bg-primary" : "bg-neutral/60"}`} />
                ))}
              </div>
              <h3 ref={headingRef} tabIndex={-1} className="mb-5 text-base font-bold outline-none">
                <span className="font-semibold text-slate">
                  Schritt {step + 1} von {STEPS.length}:
                </span>{" "}
                {STEPS[step].title}
              </h3>

              {revision?.feedback && (
                <p className="mb-5 whitespace-pre-line break-words rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm leading-relaxed text-orange-900">
                  <strong>Das soll sich ändern:</strong> {revision.feedback}
                </p>
              )}

              {step < PREVIEW && (
                <form id={formId} noValidate onSubmit={handleNext} className="space-y-6">
                  {step === 0 ? (
                    <BasicsStep form={form} errors={errors} set={set} file={video?.file} isSaved={!!video && !video.file} onFile={selectFile} />
                  ) : (
                    <ContentStep form={form} errors={errors} set={set} />
                  )}
                </form>
              )}
              {preview && video && <Preview drill={preview} videoUrl={video.previewUrl} />}
            </div>

            <footer className="shrink-0 border-t border-neutral/60 bg-slate-50 px-5 py-4 sm:px-8">
              {submitError && (
                <p role="alert" className="mb-3 flex items-start gap-2 text-sm font-semibold text-red-700">
                  <AlertCircle size={18} className="shrink-0" aria-hidden />
                  {submitError}
                </p>
              )}
              {isSending ? (
                <div className="flex min-h-11 items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <p role="status" className="text-sm font-semibold">
                      {progress < 100 ? "Video wird hochgeladen…" : "Drill wird gespeichert…"}
                    </p>
                    <progress
                      aria-label="Upload"
                      max={100}
                      value={progress}
                      className="mt-2 block h-2 w-full appearance-none overflow-hidden rounded-full bg-neutral/60 [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-neutral/60 [&::-webkit-progress-value]:bg-primary"
                    />
                  </div>
                  {progress < 100 && (
                    <>
                      <span aria-hidden className="w-10 text-right text-sm font-bold tabular-nums">
                        {progress} %
                      </span>
                      <button type="button" onClick={() => upload.current?.abort()} className={SECONDARY}>
                        Abbrechen
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <button type="button" onClick={() => (step === 0 ? close() : goTo(step - 1))} className={SECONDARY}>
                    {step === 0 ? "Schließen" : "Zurück"}
                  </button>
                  {step < PREVIEW ? (
                    <button key="next" type="submit" form={formId} className={PRIMARY}>
                      Weiter
                    </button>
                  ) : (
                    <button
                      key="submit"
                      type="button"
                      // Ein Doppelklick auf „Weiter“ landet mit dem zweiten Klick hier
                      onClick={(event) => event.detail < 2 && handleSubmit()}
                      className={PRIMARY}
                    >
                      {submitError ? "Erneut versuchen" : revision ? "Erneut einreichen" : "Einreichen"}
                    </button>
                  )}
                </div>
              )}
            </footer>
          </>
        )}
      </div>
    </dialog>
  );
}

// ═══════════════════════════════════════════════════════════
// SCHRITTE
// ═══════════════════════════════════════════════════════════

interface StepProps {
  form: DrillForm;
  errors: DrillFormErrors & { video?: string };
  set: <K extends keyof DrillForm>(field: K, value: DrillForm[K]) => void;
}

function BasicsStep({ form, errors, set, ...video }: StepProps & Omit<VideoFieldProps, "error">) {
  const { inactiveCategories } = useAppSettings();
  return (
    <>
      <VideoField {...video} error={errors.video} />

      <Field label="Titel" error={errors.title}>
        {(props) => (
          <input
            {...props}
            type="text"
            value={form.title}
            onChange={(event) => set("title", event.target.value)}
            maxLength={DRILL_LIMITS.title}
            placeholder="z. B. Euro Step unter Kontakt"
            className={INPUT}
          />
        )}
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Kategorie" error={errors.category}>
          {(props) => (
            <select {...props} value={form.category} onChange={(event) => set("category", event.target.value)} className={INPUT}>
              <option value="">Bitte wählen</option>
              {Object.entries(CATEGORY_LABELS)
                // Eine abgeschaltete Kategorie bleibt wählbar, solange sie gewählt ist (Überarbeiten, alter Link)
                .filter(([value]) => value === form.category || !inactiveCategories.includes(value))
                .map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Level" error={errors.level}>
          {(props) => (
            <select {...props} value={form.level} onChange={(event) => set("level", event.target.value)} className={INPUT}>
              <option value="">Bitte wählen</option>
              {Object.entries(LEVEL_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Dauer in Minuten" error={errors.duration}>
          {(props) => (
            <input
              {...props}
              type="text"
              inputMode="numeric"
              value={form.duration}
              onChange={(event) => set("duration", event.target.value)}
              maxLength={3}
              placeholder="z. B. 10"
              className={INPUT}
            />
          )}
        </Field>
        <Field label="Spieler" error={errors.players}>
          {(props) => (
            <input
              {...props}
              type="text"
              value={form.players}
              onChange={(event) => set("players", event.target.value)}
              maxLength={DRILL_LIMITS.players}
              placeholder="z. B. 4 bis 12 Spieler"
              className={INPUT}
            />
          )}
        </Field>
      </div>

      <fieldset>
        <legend className={LABEL}>
          Spielformen <Optional />
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ALL_SUBCATEGORIES.map(({ value, label }) => (
            <label key={value} className="cursor-pointer">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={form.subcategories.includes(value)}
                onChange={(event) =>
                  set(
                    "subcategories",
                    event.target.checked
                      ? [...form.subcategories, value]
                      : form.subcategories.filter((selected) => selected !== value)
                  )
                }
              />
              <span className="block rounded-lg border border-neutral bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate transition-colors hover:bg-ice peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white peer-focus-visible:ring-[3px] peer-focus-visible:ring-primary/40">
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}

function ContentStep({ form, errors, set }: StepProps) {
  return (
    <>
      <Field label="Ziel" hint="Was lernen die Spieler mit diesem Drill?" error={errors.objective}>
        {(props) => (
          <textarea
            {...props}
            rows={3}
            value={form.objective}
            onChange={(event) => set("objective", event.target.value)}
            maxLength={DRILL_LIMITS.objective}
            className={INPUT}
          />
        )}
      </Field>

      <RowList
        legend="Ablauf"
        optional
        rowName="Schritt"
        error={errors.execution}
        rows={form.execution}
        emptyRow=""
        max={DRILL_LIMITS.steps}
        onChange={(rows) => set("execution", rows)}
      >
        {(text, update, label) => (
          <textarea
            aria-label={label}
            rows={2}
            value={text}
            onChange={(event) => update(event.target.value)}
            maxLength={DRILL_LIMITS.stepLength}
            className={INPUT}
          />
        )}
      </RowList>

      <RowList
        legend="Coaching Points"
        rowName="Coaching Point"
        error={errors.keyPoints}
        rows={form.keyPoints}
        emptyRow=""
        max={DRILL_LIMITS.keyPoints}
        onChange={(rows) => set("keyPoints", rows)}
      >
        {(text, update, label, errorId) => (
          <input
            type="text"
            aria-label={label}
            aria-invalid={errorId !== undefined && !text.trim()}
            aria-describedby={errorId}
            value={text}
            onChange={(event) => update(event.target.value)}
            maxLength={DRILL_LIMITS.keyPointLength}
            className={INPUT}
          />
        )}
      </RowList>

      <RowList
        legend="Typische Fehler"
        optional
        rowName="Fehler"
        error={errors.mistakes}
        rows={form.mistakes}
        emptyRow={{ error: "", fix: "" }}
        max={DRILL_LIMITS.mistakes}
        onChange={(rows) => set("mistakes", rows)}
      >
        {(mistake, update, label, errorId) => (
          <div className="space-y-2">
            <textarea
              aria-label={`${label}: Was passiert`}
              aria-invalid={errorId !== undefined && !mistake.error.trim() && mistake.fix.trim() !== ""}
              aria-describedby={errorId}
              rows={2}
              value={mistake.error}
              onChange={(event) => update({ ...mistake, error: event.target.value })}
              maxLength={DRILL_LIMITS.mistakeLength}
              placeholder="Was passiert?"
              className={INPUT}
            />
            <textarea
              aria-label={`${label}: Korrektur`}
              rows={2}
              value={mistake.fix}
              onChange={(event) => update({ ...mistake, fix: event.target.value })}
              maxLength={DRILL_LIMITS.mistakeLength}
              placeholder="Wie korrigierst du das?"
              className={INPUT}
            />
          </div>
        )}
      </RowList>

      <Field label="Einschränkungen" optional hint="Regeln, die den Drill leichter oder schwerer machen." error={errors.constraints}>
        {(props) => (
          <textarea
            {...props}
            rows={2}
            value={form.constraints}
            onChange={(event) => set("constraints", event.target.value)}
            maxLength={DRILL_LIMITS.constraints}
            placeholder="z. B. höchstens ein Dribbling"
            className={INPUT}
          />
        )}
      </Field>
    </>
  );
}

/** Dieselben Bausteine wie in der Detailansicht */
function Preview({ drill, videoUrl }: { drill: DrillFormData; videoUrl: string }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-lg border border-navy bg-navy px-2.5 py-1 text-[11px] font-bold text-white">
          {CATEGORY_LABELS[drill.category]}
        </span>
        <LevelBadge level={drill.level} />
      </div>
      <h4 className="font-montserrat text-[22px] font-bold leading-tight break-words">{drill.title}</h4>
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
        <CustomVideoPlayer title={drill.title} videoUrl={videoUrl} />
      </div>
      <ul aria-label="Eckdaten" className="flex flex-wrap gap-2">
        <MetaBadge icon={<Clock size={14} />}>{drill.duration} Min</MetaBadge>
        <MetaBadge icon={<Users size={14} />}>{drill.players}</MetaBadge>
        {ALL_SUBCATEGORIES.filter(({ value }) => drill.subcategories.includes(value)).map(({ value, label }) => (
          <MetaBadge key={value} icon={<Swords size={14} />}>
            {label}
          </MetaBadge>
        ))}
      </ul>
      <InfoBox icon={<Target size={16} />} title="Ziel">
        {drill.objective}
      </InfoBox>
      {drill.constraints && (
        <InfoBox icon={<Ban size={16} />} title="Einschränkungen">
          {drill.constraints}
        </InfoBox>
      )}
      <div className="rounded-2xl bg-slate-50">
        <DrillTabs drill={drill} />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// FELDER
// ═══════════════════════════════════════════════════════════

function Optional() {
  return <span className="font-normal text-slate">(optional)</span>;
}

function ErrorText({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className="mt-1.5 text-sm font-semibold text-red-700">
      {children}
    </p>
  );
}

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  /** Bekommt die Attribute, die Eingabe, Beschriftung, Hinweis und Fehler verbinden */
  children: (props: {
    id: string;
    "aria-required": boolean;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}

function Field({ label, hint, error, optional = false, children }: FieldProps) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label} {optional && <Optional />}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-0.5 text-sm text-slate">
          {hint}
        </p>
      )}
      <div className="mt-2">
        {children({
          id,
          "aria-required": !optional,
          "aria-invalid": error !== undefined,
          "aria-describedby": describedBy || undefined,
        })}
      </div>
      {error && <ErrorText id={`${id}-error`}>{error}</ErrorText>}
    </div>
  );
}

interface RowListProps<T> {
  legend: string;
  /** Name einer Zeile, z. B. „Schritt“ */
  rowName: string;
  optional?: boolean;
  error?: string;
  rows: T[];
  emptyRow: T;
  max: number;
  onChange: (rows: T[]) => void;
  children: (row: T, update: (row: T) => void, label: string, errorId: string | undefined) => ReactNode;
}

/** Liste gleicher Eingaben. Eine Zeile bleibt immer stehen, leere zählen nicht. */
function RowList<T>({ legend, rowName, optional, error, rows, emptyRow, max, onChange, children }: RowListProps<T>) {
  const errorId = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);

  return (
    <fieldset>
      <legend className={LABEL}>
        {legend} {optional && <Optional />}
      </legend>
      <ol ref={listRef} className="mt-2 space-y-3">
        {rows.map((row, index) => (
          <li key={index} className="flex items-start gap-2">
            <span aria-hidden className="mt-3 w-5 shrink-0 text-sm font-bold text-primary">
              {index + 1}.
            </span>
            <div className="min-w-0 flex-1">
              {children(
                row,
                (changed) => onChange(rows.with(index, changed)),
                `${rowName} ${index + 1}`,
                error ? errorId : undefined
              )}
            </div>
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  flushSync(() => onChange(rows.toSpliced(index, 1)));
                  addRef.current?.focus(); // der geklickte Knopf ist weg
                }}
                aria-label={`${rowName} ${index + 1} entfernen`}
                className={`shrink-0 rounded-xl p-3 text-slate transition-colors hover:bg-red-50 hover:text-red-700 ${FOCUS_RING}`}
              >
                <Trash2 size={18} aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ol>
      {error && <ErrorText id={errorId}>{error}</ErrorText>}
      {rows.length < max && (
        <button
          ref={addRef}
          type="button"
          onClick={() => {
            flushSync(() => onChange([...rows, emptyRow]));
            listRef.current?.lastElementChild?.querySelector<HTMLElement>("input, textarea")?.focus();
          }}
          className={`mt-2 flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-bold text-primary transition-colors hover:text-navy ${FOCUS_RING}`}
        >
          <Plus size={16} aria-hidden /> {rowName} hinzufügen
        </button>
      )}
    </fieldset>
  );
}

interface VideoFieldProps {
  file?: File;
  /** Der Drill hat schon ein Video, ein neues ist freiwillig */
  isSaved: boolean;
  error?: string;
  onFile: (file?: File) => void;
}

function VideoField({ file, isSaved, error, onFile }: VideoFieldProps) {
  const { maxVideoMB } = useAppSettings();
  const id = useId();
  const [isDragging, setIsDragging] = useState(false);

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setIsDragging(false);
    onFile(event.dataTransfer.files[0]);
  }

  return (
    <div>
      <span id={`${id}-label`} className={LABEL}>
        Video
      </span>
      {/* Ein echtes Dateifeld: Klick, Tastatur und Screenreader gehen ohne eigenen Code */}
      <label
        onDragOver={() => setIsDragging(true)}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={`mt-2 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center transition-colors focus-within:ring-[3px] focus-within:ring-primary/40 ${
          isDragging
            ? "border-primary bg-ice"
            : error
              ? "border-red-500 bg-red-50"
              : file || isSaved
                ? "border-emerald-600 bg-emerald-50"
                : "border-neutral hover:border-primary hover:bg-ice/50"
        }`}
      >
        <input
          type="file"
          accept={VIDEO_TYPES.join(",")}
          aria-labelledby={`${id}-label ${id}-text`}
          aria-required
          aria-invalid={error !== undefined}
          aria-describedby={error && `${id}-error`}
          className="sr-only"
          onChange={(event) => {
            onFile(event.target.files?.[0]);
            event.target.value = ""; // sonst löst dieselbe Datei kein zweites Mal aus
          }}
        />
        {file || isSaved ? (
          <FileVideo size={28} className="text-emerald-700" aria-hidden />
        ) : (
          <UploadCloud size={28} className="text-primary" aria-hidden />
        )}
        <span id={`${id}-text`} role="status" className="max-w-full text-sm">
          {file ? (
            <>
              <span className="block truncate font-bold">{file.name}</span>
              <span className="text-slate">{(file.size / 1024 / 1024).toFixed(1).replace(".", ",")} MB, zum Ändern klicken</span>
            </>
          ) : (
            <>
              <span className="block font-bold">
                {isSaved ? "Das bisherige Video bleibt. Zum Ersetzen klicken." : "Video auswählen oder hierher ziehen"}
              </span>
              <span className="text-slate">MP4, MOV oder WebM, höchstens {maxVideoMB}&nbsp;MB</span>
            </>
          )}
        </span>
      </label>
      {error && <ErrorText id={`${id}-error`}>{error}</ErrorText>}
    </div>
  );
}
