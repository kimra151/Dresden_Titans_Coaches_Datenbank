"use client";

import { useEffect, useOptimistic, useState, useTransition, type KeyboardEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Film,
  Heart,
  ListOrdered,
  Share2,
  Swords,
  Target,
  Users,
} from "lucide-react";
import type { DrillStatus } from "@prisma/client"; // type-only → nichts im Bundle
import { incrementDrillView, setFavorite } from "@/lib/actions/drills";
import type { Drill } from "@/lib/types/drill";
import { parseRole, ROLE_LABELS } from "@/lib/roles";
import { shareCurrentPage } from "@/lib/share";
import { ALL_SUBCATEGORIES, CATEGORY_LABELS } from "@/lib/utils/labels";
import { CustomVideoPlayer } from "@/components/video/CustomVideoPlayer";
import { PlaylistSelector } from "@/components/playlists/PlaylistSelector";
import { LevelBadge } from "./DrillCardParts";
import { DrillDialog } from "./DrillDialog";
import { DrillStatusBadge } from "./DrillStatusBadge";

const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";
const BOX = "rounded-xl border border-neutral/60 bg-white";

interface DrillDetailModalProps {
  drill: Drill;
  status: DrillStatus;
  /** Rückmeldung der Prüfung, nur bei nicht freigegebenen Drills */
  adminComment: string | null;
  isFavorite: boolean;
}

export function DrillDetailModal({ drill, status, adminComment, isFavorite }: DrillDetailModalProps) {
  // Im Browser statt beim Rendern: Vorab geladene Seiten sind noch keine Aufrufe.
  // Schlägt das Zählen fehl, soll der Nutzer davon nichts merken.
  useEffect(() => {
    incrementDrillView(drill.id).catch(() => {});
  }, [drill.id]);

  return (
    <DrillDialog
      label={drill.title}
      header={
        <>
          <span className="rounded-lg border border-navy bg-navy px-2.5 py-1 text-[11px] font-bold text-white">
            {CATEGORY_LABELS[drill.category]}
          </span>
          <LevelBadge level={drill.level} />
          {status !== "APPROVED" && <DrillStatusBadge status={status} />}
        </>
      }
    >
      {/* Schmal scrollt alles zusammen, ab lg jede Spalte für sich */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain lg:flex lg:overflow-hidden">
        <div className="flex flex-col gap-5 bg-white p-5 sm:p-6 lg:w-[55%] lg:overflow-y-auto lg:border-r lg:border-neutral/60">
          {adminComment && (
            <p className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm leading-relaxed text-orange-900">
              <strong>Rückmeldung:</strong> {adminComment}
            </p>
          )}

          <h2 className="font-montserrat text-[22px] font-bold leading-tight break-words">{drill.title}</h2>

          <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-2xl bg-black">
            {drill.videoUrl ? (
              <CustomVideoPlayer title={drill.title} videoUrl={drill.videoUrl} posterImage={drill.posterImage} />
            ) : (
              <p className="flex h-full flex-col items-center justify-center gap-2 text-sm text-white/80">
                <Film size={28} aria-hidden />
                Kein Video hinterlegt
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <AuthorCard author={drill.author} />
            <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2">
              {/* Bibliothek und Playlists zeigen nur Freigegebenes, andere fände man dort nicht wieder */}
              {status === "APPROVED" && <FavoriteButton drillId={drill.id} isFavorite={isFavorite} />}
              <ShareButton title={drill.title} />
              {status === "APPROVED" && <PlaylistSelector drillId={drill.id} />}
            </div>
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

          {drill.description && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate break-words">{drill.description}</p>
          )}
          {drill.tags.length > 0 && (
            <ul aria-label="Tags" className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-primary">
              {drill.tags.map((tag) => (
                <li key={tag}>#{tag}</li>
              ))}
            </ul>
          )}
        </div>

        <DrillTabs drill={drill} />
      </div>
    </DrillDialog>
  );
}

function AuthorCard({ author }: { author: Drill["author"] }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        aria-hidden
        className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary text-sm font-bold text-white"
      >
        {author.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element -- kleines Bild, kommt fertig von Clerk
          <img src={author.avatar} alt="" className="h-full w-full object-cover" />
        ) : (
          author.name.charAt(0) || "?"
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold">{author.name}</p>
        <p className="text-xs text-slate">{ROLE_LABELS[parseRole(author.role)]}</p>
      </div>
    </div>
  );
}

/** Schwebt über dem Knopf, damit die Zeile beim Einblenden nicht springt. Bleibt leer als Live-Region im Baum. */
function ButtonMessage({ children }: { children: string }) {
  return (
    <span
      role="status"
      className="absolute bottom-full right-0 w-max max-w-40 rounded-lg bg-navy px-2.5 py-1.5 text-xs font-semibold text-white empty:p-0"
    >
      {children}
    </span>
  );
}

/** Meldung, die nach kurzer Zeit verschwindet */
function useFlashMessage() {
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2500);
    return () => clearTimeout(timer);
  }, [message]);
  return [message, setMessage] as const;
}

function FavoriteButton({ drillId, isFavorite }: { drillId: string; isFavorite: boolean }) {
  // Füllt das Herz sofort. Schlägt das Speichern fehl, springt es von selbst zurück.
  const [isActive, setIsActive] = useOptimistic(isFavorite);
  const [, startTransition] = useTransition();
  const [error, setError] = useFlashMessage();

  function toggle() {
    startTransition(async () => {
      setIsActive(!isActive);
      const result = await setFavorite(drillId, !isActive).catch(() => null);
      if (!result?.success) setError(result?.error ?? "Keine Verbindung.");
    });
  }

  return (
    <div className="relative">
      <ButtonMessage>{error}</ButtonMessage>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={isActive}
        aria-label="Favorit"
        title={isActive ? "Aus Favoriten entfernen" : "Zu Favoriten"}
        className={`block rounded-xl p-3 transition-colors hover:bg-ice ${FOCUS_RING} ${
          isActive ? "text-red-600" : "text-slate hover:text-primary"
        }`}
      >
        <Heart size={18} className={isActive ? "fill-current" : ""} aria-hidden />
      </button>
    </div>
  );
}

/** Teilen-Menü des Geräts, sonst Link kopieren */
function ShareButton({ title }: { title: string }) {
  const [message, setMessage] = useFlashMessage();

  return (
    <div className="relative">
      <ButtonMessage>{message}</ButtonMessage>
      <button
        type="button"
        onClick={async () => setMessage(await shareCurrentPage(title))}
        aria-label="Teilen"
        title="Teilen"
        className={`block rounded-xl p-3 text-slate transition-colors hover:bg-ice hover:text-primary ${FOCUS_RING}`}
      >
        {message === "Link kopiert" ? <Check size={18} aria-hidden /> : <Share2 size={18} aria-hidden />}
      </button>
    </div>
  );
}

export function MetaBadge({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-lg border border-neutral/60 bg-slate-50 px-3 py-1.5 text-xs font-semibold">
      <span className="text-primary" aria-hidden>
        {icon}
      </span>
      {children}
    </li>
  );
}

export function InfoBox({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-primary/15 bg-ice/60 p-4">
      <span className="mt-0.5 shrink-0 text-primary" aria-hidden>
        {icon}
      </span>
      <div className="min-w-0 text-sm leading-relaxed">
        <h3 className="font-bold">{title}</h3>
        <p className="break-words">{children}</p>
      </div>
    </div>
  );
}

const TABS = [
  { id: "execution", label: "Ablauf", icon: ListOrdered, empty: "Noch kein Ablauf hinterlegt." },
  { id: "keyPoints", label: "Coaching Points", icon: CheckCircle2, empty: "Noch keine Coaching Points hinterlegt." },
  { id: "mistakes", label: "Fehler", icon: AlertTriangle, empty: "Noch keine typischen Fehler hinterlegt." },
] as const;

/** Tabs nach WAI-ARIA: Pfeiltasten wechseln, Tab springt in den Inhalt */
export function DrillTabs({ drill }: { drill: Pick<Drill, "execution" | "keyPoints" | "mistakes"> }) {
  // Viele Drills haben keinen Ablauf: mit dem ersten gefüllten Tab beginnen
  const [active, setActive] = useState(() => TABS.find(({ id }) => drill[id].length > 0) ?? TABS[0]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = TABS.indexOf(active);
    const next = {
      ArrowRight: (index + 1) % TABS.length,
      ArrowLeft: (index + TABS.length - 1) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(TABS[next]);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next].focus();
  }

  return (
    <div className="flex flex-col gap-5 p-5 sm:p-6 lg:min-h-0 lg:flex-1">
      <div
        role="tablist"
        aria-label="Details"
        onKeyDown={handleKeyDown}
        className="flex shrink-0 gap-1 rounded-xl bg-navy/10 p-1"
      >
        {TABS.map((tab) => {
          const isActive = tab === active;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`drill-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls="drill-tabpanel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActive(tab)}
              className={`flex flex-auto items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-bold transition-colors ${FOCUS_RING} ${
                isActive ? "bg-white text-primary shadow-sm" : "text-slate hover:text-navy"
              }`}
            >
              <tab.icon size={15} className="hidden sm:block" aria-hidden />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        key={active.id} // neuer Tab beginnt oben
        role="tabpanel"
        id="drill-tabpanel"
        aria-labelledby={`drill-tab-${active.id}`}
        tabIndex={0}
        className={`rounded-xl text-sm leading-relaxed break-words lg:min-h-0 lg:flex-1 lg:overflow-y-auto ${FOCUS_RING}`}
      >
        {drill[active.id].length === 0 ? (
          <p className="py-10 text-center text-slate">{active.empty}</p>
        ) : active.id === "execution" ? (
          <ol className="space-y-3">
            {drill.execution.map((step, index) => (
              <li key={index} className={`flex items-start gap-3 p-4 ${BOX}`}>
                <span
                  aria-hidden
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ice text-xs font-bold text-primary"
                >
                  {index + 1}
                </span>
                <span className="min-w-0">{step}</span>
              </li>
            ))}
          </ol>
        ) : active.id === "keyPoints" ? (
          <ul className="space-y-3">
            {drill.keyPoints.map((point, index) => (
              <li key={index} className={`flex items-start gap-3 p-4 ${BOX}`}>
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden />
                <span className="min-w-0">{point}</span>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-3">
            {drill.mistakes.map((mistake, index) => (
              <li key={index} className={`overflow-hidden ${BOX}`}>
                <div className="p-4">
                  <h3 className="mb-1 text-xs font-bold text-red-700">Was passiert</h3>
                  <p>{mistake.error}</p>
                </div>
                {mistake.fix && (
                  <div className="border-t border-neutral/60 bg-emerald-50 p-4">
                    <h3 className="mb-1 text-xs font-bold text-emerald-800">Korrektur</h3>
                    <p>{mistake.fix}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
