"use client";

import { use, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { createPracticePlan } from "@/features/practice-plans/actions/practice-plans";
import { FIELD, FOCUS_RING, OFFLINE, PRIMARY, SECONDARY } from "@/features/practice-plans/components/styles";
import { parseDay } from "@/features/practice-plans/training-plan";

const LABEL = "block text-sm font-semibold text-slate";

interface NewPracticePlanPageProps {
  searchParams: Promise<{ date?: string | string[] }>;
}

/** Nur das Nötigste zum Anlegen, alles Weitere steht im Editor, der danach aufgeht */
export default function NewPracticePlanPage({ searchParams }: NewPracticePlanPageProps) {
  const router = useRouter();
  const date = parseDay(use(searchParams).date); // vom Plus im Kalender
  const [isCreating, startCreating] = useTransition();
  const [error, setError] = useState("");

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name));
    setError("");
    startCreating(async () => {
      const result = await createPracticePlan({
        title: text("title"),
        date: text("date"),
        startTime: text("startTime"),
        team: text("team"),
        theme: text("theme"),
      }).catch(() => OFFLINE);
      // replace: „Zurück“ soll aus dem Editor in den Kalender führen, nicht ins leere Formular
      if (result.success) router.replace(`/practice-plans/${result.planId}`);
      else setError(result.error);
    });
  }

  const overview = date ? `/practice-plans?date=${date}` : "/practice-plans";

  return (
    <div className="mx-auto max-w-xl pb-16">
      {/* Unter lg zeigt die Top-Bar schon „Zurück“ */}
      <Link
        href={overview}
        className={`mb-6 mt-2 hidden items-center gap-2 rounded text-sm font-semibold text-slate transition-colors hover:text-primary lg:inline-flex ${FOCUS_RING}`}
      >
        <ArrowLeft size={16} aria-hidden /> Zurück zu Trainingsplänen
      </Link>

      <form onSubmit={create} className="-mx-4 space-y-4 bg-white px-4 pt-5 md:mx-0 md:rounded-2xl md:border md:border-neutral/60 md:p-8">
        <div>
          <h1 className="font-montserrat text-xl font-bold text-navy md:text-3xl">Neues Training</h1>
          <p className="mt-1 text-sm text-slate">Drills, Dauer und Notizen kommen im nächsten Schritt dazu.</p>
        </div>

        <label className={LABEL}>
          Titel
          <input name="title" required maxLength={120} autoFocus autoComplete="off" placeholder="z. B. Pässe aus dem Dribbling" className={`mt-1 ${FIELD}`} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={LABEL}>
            Datum (optional)
            <input name="date" type="date" defaultValue={date ?? ""} className={`mt-1 ${FIELD}`} />
          </label>
          <label className={LABEL}>
            Beginn
            <input name="startTime" type="time" required defaultValue="18:00" className={`mt-1 ${FIELD}`} />
          </label>
        </div>
        <label className={LABEL}>
          Team (optional)
          <input name="team" maxLength={60} placeholder="z. B. U12a" className={`mt-1 ${FIELD}`} />
        </label>
        <label className={LABEL}>
          Thema (optional)
          <input name="theme" maxLength={200} placeholder="z. B. Finishes, Rhythmuswechsel" className={`mt-1 ${FIELD}`} />
        </label>

        {error && (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        {/* Unter md fest über der Bottom Navigation, damit der Knopf ohne Scrollen erreichbar ist */}
        <div className="sticky bottom-[var(--spacing-bottomnav)] -mx-4 flex gap-2 border-t border-neutral/40 bg-white px-4 py-3 md:static md:mx-0 md:border-0 md:p-0 md:pt-2">
          <button type="submit" disabled={isCreating} className={`${PRIMARY} max-md:flex-1`}>
            {isCreating && <Loader2 size={16} className="animate-spin" aria-hidden />}
            Plan erstellen
          </button>
          <Link href={overview} className={SECONDARY}>
            Abbrechen
          </Link>
        </div>
      </form>
    </div>
  );
}
