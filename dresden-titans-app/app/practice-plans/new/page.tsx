"use client";

import { use, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { createPracticePlan } from "@/lib/actions/practice-plans";
import { FIELD, FOCUS_RING, OFFLINE, PRIMARY, SECONDARY } from "@/components/practice-plans/styles";
import { parseDay } from "@/lib/training-plan";

const LABEL = "block text-xs font-bold text-slate";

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
      <Link
        href={overview}
        className={`mb-6 mt-2 inline-flex items-center gap-2 rounded text-[13px] font-semibold text-slate transition-colors hover:text-primary ${FOCUS_RING}`}
      >
        <ArrowLeft size={16} aria-hidden /> Zurück zu Trainingsplänen
      </Link>

      <form onSubmit={create} className="space-y-4 rounded-2xl border border-neutral/60 bg-white p-5 sm:p-8">
        <div>
          <h1 className="font-montserrat text-2xl font-bold">Neues Training</h1>
          <p className="mt-1 text-sm text-slate">Drills, Dauer und Notizen kommen im nächsten Schritt dazu.</p>
        </div>

        <label className={LABEL}>
          Titel
          <input name="title" required maxLength={120} autoFocus autoComplete="off" placeholder="z. B. Pässe aus dem Dribbling" className={`mt-1 ${FIELD}`} />
        </label>
        <div className="grid grid-cols-2 gap-4">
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

        <div className="flex gap-2 pt-2">
          <button type="submit" disabled={isCreating} className={PRIMARY}>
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
