"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Hand, Loader2, RotateCcw, Undo2, XCircle } from "lucide-react";
import type { DrillStatus } from "@prisma/client"; // type-only → nichts im Bundle
import { addReviewNote, reviewDrill, type getReviewHistory } from "@/features/admin/actions/admin";
import { isOpenReview, REVIEW_TEXT_MAX, reviewSchema, type ReviewStatus } from "@/features/admin/review";
import { DrillStatusBadge } from "@/features/drills/components/DrillStatusBadge";
import { OFFLINE } from "./FormDialog";
import { FIELD, FOCUS } from "./styles";

type History = Extract<Awaited<ReturnType<typeof getReviewHistory>>, { success: true }>["history"];

const CARD = "rounded-2xl border border-neutral/60 bg-white p-5";
const TAP = "max-lg:min-h-11 pointer-coarse:min-h-11";
const BUTTON = `flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 ${TAP} max-md:min-w-0 max-md:flex-1 max-md:flex-col max-md:gap-1 max-md:px-2 max-md:py-2 max-md:text-xs text-sm font-bold text-white transition-colors disabled:opacity-60 ${FOCUS}`;
const SMALL_BUTTON = `flex items-center gap-1.5 rounded-lg border border-neutral px-3 py-2 ${TAP} text-xs font-bold transition-colors hover:bg-ice disabled:opacity-50 ${FOCUS}`;

const DECISIONS = [
  { status: "APPROVED", label: "Freigeben", icon: CheckCircle2, className: "bg-emerald-700 hover:bg-emerald-800" },
  { status: "REVISION_REQUESTED", label: "Änderungen anfordern", icon: RotateCcw, className: "bg-orange-700 hover:bg-orange-800" },
  { status: "REJECTED", label: "Ablehnen", icon: XCircle, className: "bg-red-600 hover:bg-red-700" },
] as const;

const timeFormat = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Berlin",
});

interface ReviewPanelProps {
  drillId: string;
  status: DrillStatus;
  /** Rückmeldung der letzten Entscheidung */
  lastComment: string | null;
  history: History;
}

export function ReviewPanel({ drillId, status, lastComment, history }: ReviewPanelProps) {
  // Unter md "contents": Die Entscheidung klebt dann am Ende der Seite, nach dem Verlauf (order-last)
  return (
    <div className="flex flex-col gap-4 max-md:contents">
      <DecisionForm drillId={drillId} status={status} lastComment={lastComment} history={history} />
      <HistorySection drillId={drillId} history={history} lastComment={lastComment} />
    </div>
  );
}

function DecisionForm({ drillId, status, lastComment, history }: ReviewPanelProps) {
  const router = useRouter();
  const commentRef = useRef<HTMLTextAreaElement>(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState<ReviewStatus | null>(null);
  const [isPending, startTransition] = useTransition();

  const isQueued = status === "PENDING";
  const reviewer = history.find((entry) => entry.status === "IN_REVIEW")?.author?.name;

  function change(next: ReviewStatus) {
    const isDecision = !isOpenReview(next);
    const input = {
      drillId,
      seenStatus: status as ReviewStatus, // Entwürfe zeigt die Seite nicht an
      status: next,
      comment: isDecision ? commentRef.current?.value : undefined, // beim Übernehmen bleibt der Text im Feld
    };
    // Gleiche Prüfung wie auf dem Server, spart bei fehlendem Kommentar den Weg dorthin
    const validation = reviewSchema.safeParse(input);
    if (!validation.success) {
      setError(validation.error.issues[0].message);
      commentRef.current?.focus();
      return;
    }

    setError("");
    setRunning(next);
    startTransition(async () => {
      const result = await reviewDrill(input).catch(() => ({ success: false as const, error: OFFLINE }));
      if (!result.success) setError(result.error);
      else if (isDecision) router.push("/admin/reviews");
    });
  }

  const StageIcon = isQueued ? Hand : Undo2;

  return (
    <section
      aria-labelledby="decision-heading"
      className={`${CARD} max-md:sticky max-md:bottom-[var(--spacing-bottomnav)] max-md:z-20 max-md:order-last max-md:max-h-[50dvh] max-md:overflow-y-auto max-md:p-3 max-md:shadow-lg`}
    >
      <h2 id="decision-heading" className="mb-3 font-bold max-md:sr-only">
        Entscheidung
      </h2>

      {isOpenReview(status) && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-ice/60 p-3 text-sm max-md:mb-2 max-md:bg-transparent max-md:p-0">
          <p role="status" className="min-w-0 break-words">
            {isQueued ? "Noch prüft ihn niemand." : reviewer ? `${reviewer} prüft diesen Drill.` : "Der Drill wird geprüft."}
          </p>
          <button
            type="button"
            disabled={isPending}
            onClick={() => change(isQueued ? "IN_REVIEW" : "PENDING")}
            className={`${SMALL_BUTTON} shrink-0 bg-white`}
          >
            <StageIcon size={14} aria-hidden /> {isQueued ? "Übernehmen" : "Zurücklegen"}
          </button>
        </div>
      )}

      {lastComment && (
        <p className="mb-4 whitespace-pre-line break-words rounded-xl bg-ice/60 p-3 text-sm text-slate max-md:hidden">
          <strong className="text-navy">Letzte Rückmeldung:</strong> {lastComment}
        </p>
      )}

      <label className="block text-sm font-bold">
        Kommentar an den Coach
        <textarea
          ref={commentRef}
          rows={4}
          maxLength={REVIEW_TEXT_MAX}
          aria-describedby="comment-hint comment-error"
          aria-invalid={error !== ""}
          className={`${FIELD} max-md:field-sizing-content max-md:max-h-32 max-md:min-h-11`}
        />
      </label>
      <p id="comment-hint" className="mt-1.5 text-xs text-slate">
        Pflicht, außer beim Freigeben. <span className="max-md:hidden">Der Coach sieht ihn in seinem Profil und in der E-Mail.</span>
      </p>
      <p id="comment-error" role="alert" className="mt-2 text-sm font-semibold text-red-700 empty:hidden">
        {error}
      </p>

      <div className="mt-4 flex flex-col gap-2 max-md:mt-3 max-md:flex-row">
        {DECISIONS.filter((decision) => decision.status !== status).map(({ status: next, label, icon: Icon, className }) => (
          <button key={next} type="button" onClick={() => change(next)} disabled={isPending} className={`${BUTTON} ${className}`}>
            {isPending && running === next ? (
              <Loader2 size={16} className="animate-spin" aria-hidden />
            ) : (
              <Icon size={16} aria-hidden />
            )}
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}

function HistorySection({ drillId, history, lastComment }: Pick<ReviewPanelProps, "drillId" | "history" | "lastComment">) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const result = await addReviewNote({ drillId, text }).catch(() => ({ success: false as const, error: OFFLINE }));
      if (result.success) setText("");
      setError(result.success ? "" : result.error);
    });
  }

  return (
    <section aria-labelledby="history-heading" className={CARD}>
      <h2 id="history-heading" className="font-bold">
        Notizen und Verlauf
      </h2>
      <p id="notes-hint" className="mb-3 text-xs text-slate">
        Nur für Admins sichtbar
      </p>

      {/* Unter md hier statt in der klebenden Leiste, sonst schiebt ein langer Text die Knöpfe hinaus */}
      {lastComment && (
        <p className="mb-4 whitespace-pre-line break-words rounded-xl bg-ice/60 p-3 text-sm text-slate md:hidden">
          <strong className="text-navy">Letzte Rückmeldung:</strong> {lastComment}
        </p>
      )}

      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        readOnly={isPending}
        rows={2}
        maxLength={REVIEW_TEXT_MAX}
        aria-label="Neue interne Notiz"
        aria-describedby="notes-hint notes-error"
        placeholder="Interne Notiz"
        className={FIELD}
      />
      <p id="notes-error" role="alert" className="mt-2 text-sm font-semibold text-red-700 empty:hidden">
        {error}
      </p>
      <button type="button" onClick={save} disabled={!text.trim() || isPending} className={`${SMALL_BUTTON} ml-auto mt-2`}>
        {isPending ? "Speichert…" : "Notiz hinzufügen"}
      </button>

      {history.length > 0 && (
        <ol className="mt-4 divide-y divide-neutral/60 border-t border-neutral/60">
          {history.map(({ id, status, comment, createdAt, author }) => (
            <li key={id} className="py-3 last:pb-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate">
                {status ? (
                  <DrillStatusBadge status={status} />
                ) : (
                  <span className="rounded-md bg-ice px-2 py-1 text-xs font-bold text-navy">Notiz</span>
                )}
                <span className="font-bold text-navy">{author?.name ?? "Unbekannt"}</span>
                <time dateTime={createdAt.toISOString()}>{timeFormat.format(createdAt)}</time>
              </div>
              {comment && <p className="mt-1.5 whitespace-pre-line break-words text-sm">{comment}</p>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
