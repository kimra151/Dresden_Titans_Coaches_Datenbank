"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Check, Pencil, RotateCcw, Trash2, X } from "lucide-react";
import type { DrillStatus } from "@prisma/client"; // type-only → nichts im Bundle
import {
  batchUpdateDrillStatus,
  restoreDrills,
  softDeleteDrills,
  updateDrillBasics,
  type getAdminDrills,
} from "@/lib/actions/admin";
import { DRILL_STATUSES, sortHref, type ContentFilters, type ContentSort } from "@/lib/admin-content";
import { needsComment, REVIEW_TEXT_MAX } from "@/lib/review";
import { CATEGORY_LABELS, LEVEL_LABELS } from "@/lib/utils/labels";
import { DRILL_LIMITS } from "@/lib/validations/drill";
import { STATUS_BADGE } from "@/components/drills/DrillStatusBadge";
import { FormDialog, OFFLINE } from "./FormDialog";
import { FIELD, FOCUS, ICON_BUTTON } from "./styles";

type AdminDrill = Extract<Awaited<ReturnType<typeof getAdminDrills>>, { success: true }>["drills"][number];
type Result = Awaited<ReturnType<typeof softDeleteDrills>>;

const BATCH_BUTTON = `flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`;

const dateFormat = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeZone: "Europe/Berlin" });
const countLabel = (count: number) => (count === 1 ? "1 Drill" : `${count} Drills`);

export function AdminContentTable({ drills, filters }: { drills: AdminDrill[]; filters: ContentFilters }) {
  const [isPending, startTransition] = useTransition();
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [notice, setNotice] = useState<{ text: string; isError?: boolean; undoIds?: string[] } | null>(null);
  const [editing, setEditing] = useState<AdminDrill | null>(null);
  const [commenting, setCommenting] = useState<{ ids: string[]; status: DrillStatus } | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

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
      noticeRef.current?.focus(); // der angeklickte Knopf verschwindet mit der Zeile
    });
  }

  function toggle(id: string) {
    const next = new Set(selectedIds);
    if (!next.delete(id)) next.add(id);
    setSelectedIds(next);
  }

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
          className={`inline-flex items-center gap-1 rounded hover:text-navy ${FOCUS} ${isActive ? "text-navy" : ""}`}
        >
          {label}
          {isActive && <Arrow size={13} aria-hidden />}
        </Link>
      </th>
    );
  };

  return (
    <section aria-label="Drills" aria-busy={isPending} className="rounded-2xl border border-neutral/60 bg-white shadow-sm">
      {/* Immer sichtbar, damit die Tabelle beim ersten Haken nicht springt. top-topbar ist die Höhe der Kopfzeile. */}
      <div className="sticky top-topbar z-10 flex min-h-14 flex-wrap items-center gap-2 rounded-t-2xl border-b border-neutral/60 bg-white p-3">
        <span className="mr-auto text-sm font-bold text-navy tabular-nums">{selected.length} ausgewählt</span>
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
                className={`rounded font-bold text-primary underline hover:text-navy ${FOCUS}`}
              >
                Rückgängig
              </button>
            )}
          </p>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="px-6 py-16 text-center text-sm text-slate">
          {filters.trash ? "Keine Drills im Papierkorb gefunden." : "Keine Drills gefunden."}
        </p>
      ) : (
        // relative: Sonst ragt der unsichtbare Text der letzten Spalte aus dem Scrollbereich
        <div className="relative overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-neutral/60 bg-ice/50 text-slate">
              <tr>
                <th scope="col" className="w-10 p-0">
                  <label className="flex cursor-pointer p-3">
                    <input
                      type="checkbox"
                      aria-label="Alle auf dieser Seite auswählen"
                      checked={allSelected}
                      ref={(input) => {
                        if (input) input.indeterminate = selected.length > 0 && !allSelected;
                      }}
                      onChange={() => setSelectedIds(new Set(allSelected ? [] : rows.map((drill) => drill.id)))}
                      className={`size-4 cursor-pointer accent-primary ${FOCUS}`}
                    />
                  </label>
                </th>
                {sortHeader("title", "Titel")}
                {sortHeader("author", "Coach", "hidden md:table-cell")}
                {sortHeader("category", "Kategorie", "hidden sm:table-cell")}
                {sortHeader("status", "Status")}
                {sortHeader("views", "Aufrufe", "hidden lg:table-cell")}
                {sortHeader("date", filters.trash ? "Gelöscht" : "Eingereicht", "hidden lg:table-cell")}
                <th scope="col" className="p-3">
                  <span className="sr-only">Aktionen</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((drill) => (
                <tr key={drill.id} className="border-b border-neutral/40 last:border-0 hover:bg-ice/20">
                  <td className="p-0">
                    <label className="flex cursor-pointer p-3">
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
                    {filters.trash ? (
                      <span className="break-words font-bold text-navy">{drill.title}</span>
                    ) : (
                      <Link
                        // Entwürfe sind nicht eingereicht, die Prüfseite zeigt sie nicht
                        href={drill.status === "DRAFT" ? `/drills/${drill.id}` : `/admin/reviews/${drill.id}`}
                        className={`break-words rounded font-bold text-navy hover:text-primary ${FOCUS}`}
                      >
                        {drill.title}
                      </Link>
                    )}
                    <span className="block text-xs text-slate">{LEVEL_LABELS[drill.level]}</span>
                  </td>
                  <td className="hidden p-3 text-slate md:table-cell">{drill.author.name}</td>
                  <td className="hidden p-3 text-slate sm:table-cell">{CATEGORY_LABELS[drill.category]}</td>
                  <td className="p-3">
                    {filters.trash ? (
                      <span className={`rounded-lg px-2 py-1.5 text-xs font-bold ${STATUS_BADGE[drill.status].className}`}>
                        {STATUS_BADGE[drill.status].label}
                      </span>
                    ) : (
                      <select
                        value={drill.status}
                        onChange={(event) => changeStatus([drill.id], event.target.value as DrillStatus)}
                        aria-label={`Status von ${drill.title}`}
                        className={`cursor-pointer rounded-lg px-2 py-1.5 text-xs font-bold ${FOCUS} ${STATUS_BADGE[drill.status].className}`}
                      >
                        {DRILL_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {STATUS_BADGE[status].label}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="hidden p-3 tabular-nums text-slate lg:table-cell">{drill.views}</td>
                  <td className="hidden whitespace-nowrap p-3 text-slate lg:table-cell">
                    {dateFormat.format(drill.deletedAt ?? drill.createdAt)}
                  </td>
                  <td className="p-1.5">
                    <div className="flex justify-end">
                      {filters.trash ? (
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
                          <button
                            type="button"
                            onClick={() => setEditing(drill)}
                            aria-label={`${drill.title} bearbeiten`}
                            className={ICON_BUTTON}
                          >
                            <Pencil size={16} aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveToTrash([drill.id], true)}
                            aria-label={`${drill.title} löschen`}
                            className={ICON_BUTTON}
                          >
                            <Trash2 size={16} aria-hidden />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
