"use client";

import { useEffect, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Hand, Undo2 } from "lucide-react";
import { reviewDrill, type getReviewBoard } from "@/features/admin/actions/admin";
import { contentHref, contentUrlSchema } from "@/features/admin/admin-content";
import { REVIEW_COLUMN_KEYS, REVIEW_COLUMNS, reviewColumnOf, type ReviewColumn, type ReviewStatus } from "@/features/admin/review";
import { CATEGORY_LABELS } from "@/features/drills/labels";
import { DrillAuthorLine, LevelBadge } from "@/features/drills/components/DrillCardParts";
import { DrillStatusBadge } from "@/features/drills/components/DrillStatusBadge";
import { OFFLINE } from "./FormDialog";
import { FOCUS } from "./styles";

type Board = Extract<Awaited<ReturnType<typeof getReviewBoard>>, { success: true }>["board"];
type BoardDrill = Board[ReviewColumn]["drills"][number];
type OpenStatus = "PENDING" | "IN_REVIEW";

const dateFormat = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeZone: "Europe/Berlin" });

const EMPTY_TEXT: Record<ReviewColumn, string> = {
  pending: "Nichts offen. Neue Einreichungen erscheinen hier.",
  inReview: "Gerade prüft niemand einen Drill.",
  decided: "Noch keine Entscheidung.",
};

/** Alle Drills einer Spalte, in der Inhalte-Tabelle */
const ALL_HREF: Record<ReviewColumn, string> = {
  pending: contentHref(contentUrlSchema.parse({ status: "PENDING", order: "asc" })),
  inReview: contentHref(contentUrlSchema.parse({ status: "IN_REVIEW", order: "asc" })),
  decided: contentHref(contentUrlSchema.parse({})),
};

function moveCard(board: Board, { drill, status }: { drill: BoardDrill; status: OpenStatus }): Board {
  const from = reviewColumnOf(drill.status)!;
  const to = reviewColumnOf(status)!;
  return {
    ...board,
    [from]: { total: board[from].total - 1, drills: board[from].drills.filter(({ id }) => id !== drill.id) },
    [to]: { total: board[to].total + 1, drills: [{ ...drill, status, reviewer: null }, ...board[to].drills] },
  };
}

/**
 * Ziehen ist nur die Abkürzung für die Maus, alles geht auch über Knopf und Link.
 * Entschieden wird im Drill selbst, weil man dafür das Video sehen und oft etwas schreiben muss.
 */
export function ReviewBoard({ board: savedBoard }: { board: Board }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [board, showMove] = useOptimistic(savedBoard, moveCard);
  const [dragged, setDragged] = useState<BoardDrill | null>(null);
  const [message, setMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  // Fehler bleiben stehen, bis wieder etwas klappt
  useEffect(() => {
    if (!message || message.isError) return;
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  function move(drill: BoardDrill, status: OpenStatus) {
    if (isPending) return;
    startTransition(async () => {
      showMove({ drill, status });
      const result = await reviewDrill({
        drillId: drill.id,
        seenStatus: drill.status as ReviewStatus, // Entwürfe stehen nicht auf dem Board
        status,
      }).catch(() => ({ success: false as const, error: OFFLINE }));
      setMessage(
        result.success
          ? { text: `„${drill.title}“ ${status === "IN_REVIEW" ? "übernommen" : "zurück in der Warteschlange"}.` }
          : { text: result.error, isError: true },
      );
    });
  }

  function drop(column: ReviewColumn) {
    if (!dragged) return;
    setDragged(null);
    if (column === "decided") router.push(`/admin/reviews/${dragged.id}`);
    else move(dragged, column === "pending" ? "PENDING" : "IN_REVIEW");
  }

  return (
    <>
      {/* Liegt immer im Dokument, sonst lesen Screenreader die erste Meldung nicht vor. Schwebt, damit das Board nicht springt. */}
      <p
        role="status"
        className={`fixed inset-x-4 bottom-[calc(1rem+var(--spacing-bottomnav))] z-20 mx-auto w-fit break-words rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg empty:p-0 ${
          message?.isError ? "bg-red-700" : "bg-navy"
        }`}
      >
        {message?.text}
      </p>

      {/* Unter md stehen die Spalten untereinander, ab md wischt man, ab lg stehen alle nebeneinander */}
      <div
        aria-busy={isPending}
        className="grid items-start max-md:grid-cols-1 gap-4 pb-4 md:-mx-8 md:snap-x md:snap-mandatory md:scroll-px-8 md:auto-cols-[45%] md:grid-flow-col md:overflow-x-auto md:px-8 lg:mx-0 lg:auto-cols-fr lg:overflow-visible lg:px-0"
      >
        {REVIEW_COLUMN_KEYS.map((column) => {
          const { total, drills } = board[column];
          const isTarget = dragged !== null && reviewColumnOf(dragged.status) !== column;
          return (
            <section
              key={column}
              aria-labelledby={`column-${column}`}
              onDragOver={(event) => isTarget && event.preventDefault()} // erlaubt das Ablegen
              onDrop={(event) => {
                event.preventDefault();
                if (isTarget) drop(column);
              }}
              className={`min-w-0 snap-start rounded-2xl border-2 p-3 transition-colors ${
                isTarget ? "border-dashed border-primary bg-white" : "border-transparent bg-neutral/30"
              }`}
            >
              <h2 id={`column-${column}`} className="flex items-center gap-2 px-1 font-bold text-navy">
                {REVIEW_COLUMNS[column].label}
                <span className="rounded-md bg-white px-2 py-0.5 text-xs tabular-nums text-slate">{total}</span>
              </h2>
              {isTarget && column === "decided" && (
                <p className="px-1 pt-1 text-xs text-slate">Loslassen öffnet den Drill, dort entscheidest du.</p>
              )}

              {drills.length === 0 ? (
                <p className="px-1 py-8 text-center text-sm text-slate">{EMPTY_TEXT[column]}</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-3">
                  {drills.map((drill) => (
                    <ReviewCard
                      key={drill.id}
                      drill={drill}
                      isPending={isPending}
                      onMove={move}
                      onDrag={setDragged}
                    />
                  ))}
                </ul>
              )}
              {total > drills.length && (
                <Link
                  href={ALL_HREF[column]}
                  className={`mt-3 flex items-center justify-center rounded-xl p-2 max-lg:min-h-11 pointer-coarse:min-h-11 text-sm font-bold text-primary hover:text-navy ${FOCUS}`}
                >
                  {column === "decided" ? "Alle Inhalte ansehen" : `Alle ${total} ansehen`}
                </Link>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

interface ReviewCardProps {
  drill: BoardDrill;
  isPending: boolean;
  onMove: (drill: BoardDrill, status: OpenStatus) => void;
  onDrag: (drill: BoardDrill | null) => void;
}

function ReviewCard({ drill, isPending, onMove, onDrag }: ReviewCardProps) {
  const isDecided = reviewColumnOf(drill.status) === "decided";
  const isQueued = drill.status === "PENDING";
  const MoveIcon = isQueued ? Hand : Undo2;

  return (
    <li
      draggable={!isDecided && !isPending}
      onDragStart={() => onDrag(drill)}
      onDragEnd={() => onDrag(null)}
      className={`relative rounded-xl border border-neutral/60 bg-white p-4 shadow-sm transition-colors hover:border-primary/40 has-[a:focus-visible]:ring-[3px] has-[a:focus-visible]:ring-primary ${
        isDecided ? "" : "lg:cursor-grab"
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {isDecided && <DrillStatusBadge status={drill.status} />}
        <span className="rounded-lg border border-navy bg-navy px-2.5 py-1 text-xs font-bold text-white">
          {CATEGORY_LABELS[drill.category]}
        </span>
        <LevelBadge level={drill.level} />
      </div>
      <h3 className="line-clamp-2 break-words text-base font-bold leading-snug text-navy">
        {/* after: macht die ganze Karte klickbar, vorgelesen wird nur der Titel. Ziehen soll die Karte, nicht den Link. */}
        <Link
          href={`/admin/reviews/${drill.id}`}
          prefetch={false}
          draggable={false}
          className="outline-none after:absolute after:inset-0"
        >
          {drill.title}
        </Link>
      </h3>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate">
        <DrillAuthorLine author={drill.author} />
        <span>{dateFormat.format(drill.createdAt)}</span>
      </div>
      {drill.adminComment && (
        <p className="mt-2 line-clamp-2 break-words text-sm text-slate">
          <span className="font-bold text-navy">{isDecided ? "Rückmeldung:" : "Frühere Rückmeldung:"}</span>{" "}
          {drill.adminComment}
        </p>
      )}
      {!isDecided && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-xs font-semibold text-navy">
            {drill.reviewer && !isQueued && `Prüft: ${drill.reviewer}`}
          </p>
          {/* relative: liegt über der klickbaren Karte */}
          <button
            type="button"
            disabled={isPending}
            onClick={() => onMove(drill, isQueued ? "IN_REVIEW" : "PENDING")}
            aria-label={`${drill.title} ${isQueued ? "übernehmen" : "zurücklegen"}`}
            className={`relative flex shrink-0 items-center gap-1.5 rounded-lg border border-neutral bg-white px-3 py-2 max-lg:min-h-11 pointer-coarse:min-h-11 text-xs font-bold text-navy transition-colors hover:bg-ice disabled:opacity-50 ${FOCUS}`}
          >
            <MoveIcon size={14} aria-hidden /> {isQueued ? "Übernehmen" : "Zurücklegen"}
          </button>
        </div>
      )}
    </li>
  );
}
