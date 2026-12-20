"use client";

import { Ban, Clock, Swords, Target, Users } from "lucide-react";
import type { DrillForm, DrillFormData, DrillFormErrors } from "@/features/drills/form";
import { ALL_SUBCATEGORIES, CATEGORY_LABELS, LEVEL_LABELS } from "@/features/drills/labels";
import { DRILL_LIMITS } from "@/features/drills/validation";
import { useAppSettings } from "@/features/shell/components/AppSettingsContext";
import { LevelBadge } from "@/features/drills/components/DrillCardParts";
import { DrillTabs, InfoBox, MetaBadge } from "@/features/drills/components/DrillDetailModal";
import { CustomVideoPlayer } from "@/features/drills/components/video/CustomVideoPlayer";
import { Field, INPUT, LABEL, Optional, RowList } from "@/features/drills/components/SubmitContentFields";
import { VideoField, type VideoFieldProps } from "@/features/drills/components/SubmitContentVideoField";

export interface StepProps {
  form: DrillForm;
  errors: DrillFormErrors & { video?: string };
  set: <K extends keyof DrillForm>(field: K, value: DrillForm[K]) => void;
}

export function BasicsStep({ form, errors, set, ...video }: StepProps & Omit<VideoFieldProps, "error">) {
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
              <span className="flex min-h-11 items-center rounded-lg border border-neutral bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate transition-colors hover:bg-ice peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white peer-focus-visible:ring-[3px] peer-focus-visible:ring-primary/40">
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}

export function ContentStep({ form, errors, set }: StepProps) {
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
export function Preview({ drill, videoUrl }: { drill: DrillFormData; videoUrl: string }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-lg border border-navy bg-navy px-2.5 py-1 text-xs font-bold text-white">
          {CATEGORY_LABELS[drill.category]}
        </span>
        <LevelBadge level={drill.level} />
      </div>
      <h4 className="font-montserrat text-xl font-bold leading-tight break-words">{drill.title}</h4>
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
