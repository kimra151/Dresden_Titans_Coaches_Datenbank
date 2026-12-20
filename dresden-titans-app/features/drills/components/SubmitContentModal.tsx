"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { createDrill, resubmitDrill } from "@/features/drills/actions/drills";
import { getUploadTargets } from "@/features/drills/actions/uploadFileToR2";
import type { Drill } from "@/features/drills/types";
import { checkDrillForm, drillToForm, EMPTY_DRILL_FORM, type DrillForm, type DrillFormErrors } from "@/features/drills/form";
import { createPoster } from "@/features/drills/video-poster";
import { uploadFile } from "@/shared/lib/upload";
import { videoFileError } from "@/features/drills/validation";
import { useAppSettings } from "@/features/shell/components/AppSettingsContext";
import { FOCUS_RING, PRIMARY, SECONDARY } from "@/features/drills/components/SubmitContentFields";
import { BasicsStep, ContentStep, Preview } from "@/features/drills/components/SubmitContentSteps";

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
      className="dialog-full md:h-fit md:max-h-[90dvh] md:w-[calc(100%-1.5rem)] md:max-w-2xl md:shadow-lg"
    >
      <div className="flex h-full flex-col pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:h-auto md:max-h-[90dvh] md:px-0">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral/60 pb-3 pl-5 pr-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:pl-8 md:pt-3">
          <h2 id={titleId} className="font-montserrat text-xl font-bold">
            {revision ? "Drill überarbeiten" : "Drill einreichen"}
          </h2>
          <button
            type="button"
            onClick={close}
            disabled={isSending}
            aria-label="Schließen"
            className={`flex h-11 w-11 items-center justify-center rounded-full text-slate transition-colors hover:bg-ice hover:text-navy disabled:invisible ${FOCUS_RING}`}
          >
            <X size={20} aria-hidden />
          </button>
        </header>

        {isDone ? (
          <div className="flex flex-col items-center gap-4 overflow-y-auto px-5 py-12 pb-[calc(3rem+env(safe-area-inset-bottom))] text-center sm:px-8 md:pb-12">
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

            <footer className="shrink-0 border-t border-neutral/60 bg-slate-50 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-8 md:pb-4">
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
