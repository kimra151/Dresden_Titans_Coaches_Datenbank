"use client";

import { useId, useRef, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Plus, Trash2 } from "lucide-react";

export const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";
export const LABEL = "block text-sm font-bold text-navy";
export const INPUT =
  "w-full rounded-xl border border-neutral bg-slate-50 px-4 py-3 text-base text-navy outline-none transition-colors placeholder:text-slate/70 focus:border-primary focus:bg-white focus:ring-[3px] focus:ring-primary/20 aria-invalid:border-red-500 aria-invalid:focus:ring-red-200 md:text-sm";
export const PRIMARY = `inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-navy ${FOCUS_RING}`;
export const SECONDARY = `min-h-11 rounded-xl px-4 py-3 text-sm font-semibold text-slate transition-colors hover:bg-ice hover:text-navy ${FOCUS_RING}`;

export function Optional() {
  return <span className="font-normal text-slate">(optional)</span>;
}

export function ErrorText({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className="mt-1.5 text-sm font-semibold text-red-700">
      {children}
    </p>
  );
}

export interface FieldProps {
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

export function Field({ label, hint, error, optional = false, children }: FieldProps) {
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

export interface RowListProps<T> {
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
export function RowList<T>({ legend, rowName, optional, error, rows, emptyRow, max, onChange, children }: RowListProps<T>) {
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
                className={`shrink-0 flex size-11 items-center justify-center rounded-xl text-slate transition-colors hover:bg-red-50 hover:text-red-700 ${FOCUS_RING}`}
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
          className={`mt-2 flex min-h-11 items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-bold text-primary transition-colors hover:text-navy ${FOCUS_RING}`}
        >
          <Plus size={16} aria-hidden /> {rowName} hinzufügen
        </button>
      )}
    </fieldset>
  );
}
