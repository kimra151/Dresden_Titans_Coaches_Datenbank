"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Pencil, RotateCcw, Trash2, X } from "lucide-react";
import type { DrillStatus } from "@prisma/client"; // type-only → nichts im Bundle
import {
  batchUpdateDrillStatus,
  restoreDrills,
  softDeleteDrills,
  updateDrillBasics,
  type getAdminDrills,
} from "@/features/admin/actions/admin";
import { contentHref, contentUrlSchema, DRILL_STATUSES, sortHref, type ContentFilters, type ContentSort } from "@/features/admin/admin-content";
import { needsComment, REVIEW_TEXT_MAX } from "@/features/admin/review";
import { CATEGORY_LABELS, LEVEL_LABELS } from "@/features/drills/labels";
import { DRILL_LIMITS } from "@/features/drills/validation";
import { STATUS_BADGE } from "@/features/drills/components/DrillStatusBadge";
import { FormDialog, OFFLINE } from "./FormDialog";
import { CHECK_LABEL, FIELD, FOCUS, ICON_BUTTON, TOUCH } from "./styles";

type AdminDrill = Extract<Awaited<ReturnType<typeof getAdminDrills>>, { success: true }>["drills"][number];
type Result = Awaited<ReturnType<typeof softDeleteDrills>>;

const BATCH_BUTTON = `flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white transition-colors max-md:flex-1 disabled:cursor-not-allowed disabled:opacity-40 ${TOUCH} ${FOCUS}`;

const dateFormat = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeZone: "Europe/Berlin" });
const countLabel = (count: number) => (count === 1 ? "1 Drill" : `${count} Drills`);

export function AdminContentTable({ drills, filters }: { drills: AdminDrill[]; filters: ContentFilters }) {
  const [isPending, startTransition] = useTransition();
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [notice, setNotice] = useState<{ text: string; isError?: boolean; undoIds?: string[] } | null>(null);
  const [editing, setEditing] = useState<AdminDrill | null>(null);
  const [commenting, setCommenting] = useState<{ ids: string[]; status: DrillStatus } | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const focusNotice = useRef(false);

  // Die Meldung steht über der Liste, der angeklickte Knopf ist oft weg. Im offenen Dialog wirkt focus() nicht, deshalb erst danach.
  useEffect(() => {
    if (!focusNotice.current || commenting || editing) return;
    focusNotice.current = false;
    noticeRef.current?.focus();
  }, [notice, commenting, editing]);
  const router = useRouter();

  // Zeigt den neuen Status sofort. Scheitert die Action, springt die Auswahl zurück.
  const [rows, showStatus] = useOptimistic(
    drills,
    (current, change: { ids: string[]; status: DrillStatus }) =>
      current.map((drill) => (change.ids.includes(drill.id) ? { ...drill, status: change.status } : drill)),
  );

  // Nur was zu sehen ist, zählt: Drills, die nach einer Änderung fehlen, fallen aus der Auswahl
  const selected = rows.filter((drill) => selectedIds.has(drill.id)).map((drill) => drill.id);
  const allSelected = rows.length > 0 && selected.length === rows.length;

  function report(result: Result, ids: string[], done: string, undoIds?: string[]) {
    focusNotice.current = true;
    if (!result.success) return setNotice({ text: result.error, isError: true });
    const skipped = ids.length - result.count;
    setSelectedIds(new Set());
    setNotice({
      text: `${countLabel(result.count)} ${done}.${skipped ? ` ${countLabel(skipped)} unverändert.` : ""}`,
      undoIds,
    });
  }

  function changeStatus(ids: string[], status: DrillStatus) {
    if (isPending) return;
    if (needsComment(status)) return setCommenting({ ids, status });
    startTransition(async () => {
      showStatus({ ids, status });
      const result = await batchUpdateDrillStatus({ ids, status }).catch(() => ({ success: false as const, error: OFFLINE }));
      report(result, ids, `auf „${STATUS_BADGE[status].label}“ gesetzt`);
    });
  }

  function moveToTrash(ids: string[], trashed: boolean) {
    if (isPending) return;
    startTransition(async () => {
      const action = trashed ? softDeleteDrills : restoreDrills;
      const result = await action(ids).catch(() => ({ success: false as const, error: OFFLINE }));
      report(result, ids, trashed ? "in den Papierkorb verschoben" : "wiederhergestellt", trashed ? ids : undefined);
    });
  }

  function toggle(id: string) {
    const next = new Set(selectedIds);
    if (!next.delete(id)) next.add(id);
    setSelectedIds(next);
  }

  const selectAllBox = (
    <input
      type="checkbox"
      aria-label="Alle auswählen (diese Seite)"
      checked={allSelected}
      ref={(input) => {
        if (input) input.indeterminate = selected.length > 0 && !allSelected;
      }}
      onChange={() => setSelectedIds(new Set(allSelected ? [] : rows.map((drill) => drill.id)))}
      className={`size-4 cursor-pointer accent-primary ${FOCUS}`}
    />
  );
  const dateLabel = filters.trash ? "Gelöscht" : "Eingereicht";
  const SORT_OPTIONS: [ContentSort, string][] = [
    ["title", "Titel"],
    ["author", "Coach"],
    ["category", "Kategorie"],
    ["status", "Status"],
    ["views", "Aufrufe"],
    ["date", dateLabel],
  ];
  const isFiltered = Boolean(filters.search || filters.status || filters.category || filters.level);

  const statusControl = (drill: AdminDrill, className: string) =>
    filters.trash ? (
      <span className={`rounded-lg px-2 py-1.5 text-xs font-bold ${STATUS_BADGE[drill.status].className}`}>
        {STATUS_BADGE[drill.status].label}
      </span>
    ) : (
      <select
        value={drill.status}
        onChange={(event) => changeStatus([drill.id], event.target.value as DrillStatus)}
        aria-label={`Status von ${drill.title}`}
        className={`cursor-pointer rounded-lg font-bold ${TOUCH} ${FOCUS} ${STATUS_BADGE[drill.status].className} ${className}`}
      >
        {DRILL_STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_BADGE[status].label}
          </option>
        ))}
      </select>
    );

  const actions = (drill: AdminDrill) =>
    filters.trash ? (
      <button
        type="button"
        onClick={() => moveToTrash([drill.id], false)}
        aria-label={`${drill.title} wiederherstellen`}
        className={ICON_BUTTON}
      >
        <RotateCcw size={16} aria-hidden />
      </button>
    ) : (
      <>
        <button type="button" onClick={() => setEditing(drill)} aria-label={`${drill.title} bearbeiten`} className={ICON_BUTTON}>
          <Pencil size={16} aria-hidden />
        </button>
        <button type="button" onClick={() => moveToTrash([drill.id], true)} aria-label={`${drill.title} löschen`} className={ICON_BUTTON}>
          <Trash2 size={16} aria-hidden />
        </button>
      </>
    );

  const titleLink = (drill: AdminDrill, className = "") =>
    filters.trash ? (
      <span className={`break-words font-bold text-navy ${className}`}>{drill.title}</span>
    ) : (
      <Link
        // Entwürfe sind nicht eingereicht, die Prüfseite zeigt sie nicht
        href={drill.status === "DRAFT" ? `/drills/${drill.id}` : `/admin/reviews/${drill.id}`}
        className={`break-words rounded font-bold text-navy hover:text-primary ${FOCUS} ${className}`}
      >
        {drill.title}
      </Link>
    );

  const sortHeader = (sort: ContentSort, label: string, className = "") => {
    const isActive = filters.sort === sort;
    const Arrow = filters.order === "asc" ? ArrowUp : ArrowDown;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (filters.order === "asc" ? "ascending" : "descending") : undefined}
        className={`p-3 text-left ${className}`}
      >
        <Link
          href={sortHref(filters, sort)}
          scroll={false}
          className={`inline-flex items-center gap-1 rounded hover:text-navy max-lg:min-w-11 pointer-coarse:min-w-11 ${TOUCH} ${FOCUS} ${isActive ? "text-navy" : ""}`}
        >
          {label}
          {isActive && <Arrow size={13} aria-hidden />}
        </Link>
      </th>
    );
  };

  return (
    <section aria-label="Drills" aria-busy={isPending} className="flex flex-col rounded-2xl border border-neutral/60 bg-white shadow-sm">
      {/* Ab md immer sichtbar, damit die Tabelle beim ersten Haken nicht springt (top-topbar = Höhe der Kopfzeile).
          Am Handy steht die Leiste als Letztes im Abschnitt und klebt unten über der Bottom Navigation: Am Seitenende
          liegt sie unter dem letzten Eintrag statt darauf. Ohne Auswahl ist sie dort weg. */}
      <div
        className={`z-10 flex flex-wrap items-center gap-2 border-neutral/60 bg-white p-3 max-md:sticky max-md:bottom-[var(--spacing-bottomnav)] max-md:order-last max-md:rounded-b-2xl max-md:border-t max-md:shadow-lg max-md:shadow-navy/10 md:sticky md:top-topbar md:min-h-14 md:rounded-t-2xl md:border-b ${selected.length === 0 ? "max-md:hidden" : ""}`}
      >
        <span className="text-sm font-bold text-navy tabular-nums max-md:w-full md:mr-auto">{selected.length} ausgewählt</span>
        {filters.trash ? (
          <button
            type="button"
            disabled={selected.length === 0}
            onClick={() => moveToTrash(selected, false)}
            className={`${BATCH_BUTTON} bg-primary hover:bg-navy`}
          >
            <RotateCcw size={14} aria-hidden /> Wiederherstellen
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={selected.length === 0}
              onClick={() => changeStatus(selected, "APPROVED")}
              className={`${BATCH_BUTTON} bg-emerald-700 hover:bg-emerald-800`}
            >
              <Check size={14} aria-hidden /> Freigeben
            </button>
            <button
              type="button"
              disabled={selected.length === 0}
              onClick={() => changeStatus(selected, "REJECTED")}
              className={`${BATCH_BUTTON} bg-red-600 hover:bg-red-700`}
            >
              <X size={14} aria-hidden /> Ablehnen
            </button>
            <button
              type="button"
              disabled={selected.length === 0}
              onClick={() => moveToTrash(selected, true)}
              className={`${BATCH_BUTTON} bg-slate hover:bg-navy`}
            >
              <Trash2 size={14} aria-hidden /> Löschen
            </button>
          </>
        )}
      </div>

      {/* role=status liegt immer im Dokument, sonst lesen Screenreader die erste Meldung nicht vor */}
      <div ref={noticeRef} tabIndex={-1} role="status" className="outline-none">
        {notice && (
          <p
            className={`flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-neutral/60 px-4 py-3 text-sm font-semibold ${
              notice.isError ? "bg-red-50 text-red-700" : "bg-ice/60 text-navy"
            }`}
          >
            {notice.text}
            {notice.undoIds && (
              <button
                type="button"
                onClick={() => moveToTrash(notice.undoIds!, false)}
                className={`inline-flex items-center rounded px-1 font-bold text-primary underline hover:text-navy ${TOUCH} ${FOCUS}`}
              >
                Rückgängig
              </button>
            )}
          </p>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <p className="text-sm text-slate">
            {filters.trash ? "Keine Drills im Papierkorb gefunden." : "Keine Drills gefunden."}
          </p>
          {isFiltered && (
            <Link
              href={contentHref({ ...contentUrlSchema.parse({}), trash: filters.trash })}
              className={`mt-2 inline-flex items-center rounded px-2 text-sm font-bold text-primary hover:text-navy ${TOUCH} ${FOCUS}`}
            >
              Filter zurücksetzen
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Unter md eine Liste: Tabellen mit display:block verlieren ihre Rollen. Je Breite ist nur eine Fassung da. */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-neutral/60 bg-ice/50 px-1 text-sm text-slate md:hidden">
            <label className={`${CHECK_LABEL} items-center gap-3`}>
              {selectAllBox}
              Alle auswählen
            </label>
            <div className="ml-auto flex items-center gap-1">
              <select
                value={filters.sort}
                onChange={(event) => router.push(sortHref(filters, event.target.value as ContentSort), { scroll: false })}
                aria-label="Sortieren nach"
                className={`rounded-lg border border-neutral/80 bg-white px-2 py-1.5 text-base text-navy ${TOUCH} ${FOCUS}`}
              >
                {SORT_OPTIONS.map(([sort, label]) => (
                  <option key={sort} value={sort}>
                    {label}
                  </option>
                ))}
              </select>
              <Link
                href={sortHref(filters, filters.sort)}
                scroll={false}
                aria-label={`Reihenfolge umkehren, jetzt ${filters.order === "asc" ? "aufsteigend" : "absteigend"}`}
                className={ICON_BUTTON}
              >
                {filters.order === "asc" ? <ArrowUp size={16} aria-hidden /> : <ArrowDown size={16} aria-hidden />}
              </Link>
            </div>
          </div>
          <ul className="md:hidden">
            {rows.map((drill) => (
              <li key={drill.id} className="flex items-start border-b border-neutral/40 pr-1 last:border-0">
                <label className={CHECK_LABEL}>
                  <input
                    type="checkbox"
                    aria-label={`${drill.title} auswählen`}
                    checked={selectedIds.has(drill.id)}
                    onChange={() => toggle(drill.id)}
                    className={`size-4 cursor-pointer accent-primary ${FOCUS}`}
                  />
                </label>
                <div className="min-w-0 flex-1 py-1.5">
                  {titleLink(drill, "inline-flex min-h-11 items-center")}
                  <p className="text-sm text-slate">
                    {[
                      drill.author.name,
                      CATEGORY_LABELS[drill.category],
                      LEVEL_LABELS[drill.level],
                      `${drill.views} Aufrufe`,
                      dateFormat.format(drill.deletedAt ?? drill.createdAt),
                    ].join(" · ")}
                  </p>
                  <div className="mt-1.5">{statusControl(drill, "px-3 py-1.5 text-base")}</div>
                </div>
                <div className="flex shrink-0">{actions(drill)}</div>
              </li>
            ))}
          </ul>
          {/* relative: Sonst ragt der unsichtbare Text der letzten Spalte aus dem Scrollbereich */}
          <div className="relative hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-neutral/60 bg-ice/50 text-slate">
                <tr>
                  <th scope="col" className="w-10 p-0">
                    <label className={CHECK_LABEL}>{selectAllBox}</label>
                  </th>
                  {sortHeader("title", "Titel")}
                  {sortHeader("author", "Coach", "hidden md:table-cell")}
                  {sortHeader("category", "Kategorie", "hidden sm:table-cell")}
                  {sortHeader("status", "Status")}
                  {sortHeader("views", "Aufrufe", "hidden lg:table-cell")}
                  {sortHeader("date", dateLabel, "hidden lg:table-cell")}
                  <th scope="col" className="p-3">
                    <span className="sr-only">Aktionen</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((drill) => (
                  <tr key={drill.id} className="border-b border-neutral/40 last:border-0 hover:bg-ice/20">
                    <td className="p-0">
                      <label className={CHECK_LABEL}>
                        <input
                          type="checkbox"
                          aria-label={`${drill.title} auswählen`}
                          checked={selectedIds.has(drill.id)}
                          onChange={() => toggle(drill.id)}
                          className={`size-4 cursor-pointer accent-primary ${FOCUS}`}
                        />
                      </label>
                    </td>
                    <td className="min-w-40 p-3">
                      {titleLink(drill, "max-lg:-my-3 max-lg:inline-block max-lg:py-3 pointer-coarse:-my-3 pointer-coarse:inline-block pointer-coarse:py-3")}
                      <span className="block text-xs text-slate">{LEVEL_LABELS[drill.level]}</span>
                    </td>
                    <td className="hidden p-3 text-slate md:table-cell">{drill.author.name}</td>
                    <td className="hidden p-3 text-slate sm:table-cell">{CATEGORY_LABELS[drill.category]}</td>
                    <td className="p-3">{statusControl(drill, "px-2 py-1.5 text-xs")}</td>
                    <td className="hidden p-3 tabular-nums text-slate lg:table-cell">{drill.views}</td>
                    <td className="hidden whitespace-nowrap p-3 text-slate lg:table-cell">
                      {dateFormat.format(drill.deletedAt ?? drill.createdAt)}
                    </td>
                    <td className="p-1.5">
                      <div className="flex justify-end">{actions(drill)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {commenting && (
        <FormDialog
          title={`${countLabel(commenting.ids.length)}: ${STATUS_BADGE[commenting.status].label}`}
          submitLabel={commenting.status === "REJECTED" ? "Ablehnen" : "Zurückgeben"}
          onClosed={() => setCommenting(null)}
          onSubmit={async (data) => {
            const { ids, status } = commenting;
            const result = await batchUpdateDrillStatus({ ids, status, comment: String(data.get("comment")) });
            if (result.success) report(result, ids, `auf „${STATUS_BADGE[status].label}“ gesetzt`);
            return result;
          }}
        >
          <label className="block text-sm font-bold">
            Kommentar an den Coach
            <textarea name="comment" required rows={4} maxLength={REVIEW_TEXT_MAX} className={FIELD} />
          </label>
          <p className="-mt-2 text-xs text-slate">
            {commenting.ids.length > 1 ? "Gilt für alle ausgewählten Drills. " : ""}Der Coach sieht ihn in seinem Profil und in der E-Mail.
          </p>
        </FormDialog>
      )}

      {editing && (
        <FormDialog
          title="Drill bearbeiten"
          submitLabel="Speichern"
          onClosed={() => setEditing(null)}
          onSubmit={async (data) => {
            // Der Server prüft die Werte, auch die der Auswahlfelder
            const input = { id: editing.id, ...Object.fromEntries(data) } as Parameters<typeof updateDrillBasics>[0];
            const result = await updateDrillBasics(input);
            if (result.success) report(result, [editing.id], "gespeichert");
            return result;
          }}
        >
          <label className="block text-sm font-bold">
            Titel
            <input
              name="title"
              defaultValue={editing.title}
              required
              autoComplete="off"
              enterKeyHint="next"
              minLength={3}
              maxLength={DRILL_LIMITS.title}
              className={FIELD}
            />
          </label>
          <label className="block text-sm font-bold">
            Kategorie
            <select name="category" defaultValue={editing.category} className={FIELD}>
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-bold">
            Level
            <select name="level" defaultValue={editing.level} className={FIELD}>
              {Object.entries(LEVEL_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </FormDialog>
      )}
    </section>
  );
}
