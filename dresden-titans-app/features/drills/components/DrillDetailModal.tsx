"use client";

import { useEffect, useOptimistic, useState, useSyncExternalStore, useTransition, type KeyboardEvent, type ReactNode } from "react";
import { Ban, Check, CheckCircle2, Film, Heart, Share2, Target } from "lucide-react";
import type { DrillStatus } from "@prisma/client"; // type-only → nichts im Bundle
import { incrementDrillView, setFavorite } from "@/features/drills/actions/drills";
import type { Drill } from "@/features/drills/types";
import { parseRole, ROLE_LABELS } from "@/features/auth/roles";
import { shareCurrentPage } from "@/shared/lib/share";
import { ALL_SUBCATEGORIES, CATEGORY_LABELS } from "@/features/drills/labels";
import { CustomVideoPlayer } from "@/features/drills/components/video/CustomVideoPlayer";
import { PlaylistSelector } from "@/features/playlists/components/PlaylistSelector";
import { LevelBadge } from "./DrillCardParts";
import { DrillDialog } from "./DrillDialog";
import { DrillStatusBadge } from "./DrillStatusBadge";

const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";
// 44 px unter lg und bei Touch
const TOUCH = "max-lg:min-h-11 pointer-coarse:min-h-11";
// Unter lg sind die Spalten `contents`: Jeder Teil braucht dort seinen eigenen Seitenrand
const PAD_X = "max-lg:px-5 sm:max-lg:px-6";

const NARROW = "(width < 64rem)";
function watchNarrow(onChange: () => void) {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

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

  // „Zu Playlist“ steht unter lg ganz unten und muss dort auch im Quelltext nach den Tabs kommen (Tab-Reihenfolge).
  // Nicht zweimal rendern, PlaylistSelector hat feste IDs.
  const isNarrow = useSyncExternalStore(watchNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const playlistSelector = status === "APPROVED" && <PlaylistSelector drillId={drill.id} wide />;

  return (
    <DrillDialog
      label={drill.title}
      header={
        <>
          <span className="rounded-lg border border-navy bg-navy px-2.5 py-1 text-xs font-bold text-white">
            {CATEGORY_LABELS[drill.category]}
          </span>
          <LevelBadge level={drill.level} />
          {status !== "APPROVED" && <DrillStatusBadge status={status} />}
        </>
      }
      actions={
        <>
          {/* Bibliothek und Playlists zeigen nur Freigegebenes, andere fände man dort nicht wieder */}
          {status === "APPROVED" && <FavoriteButton drillId={drill.id} isFavorite={isFavorite} />}
          <ShareButton title={drill.title} />
        </>
      }
    >
      {/* Unter lg ein Strom: Die Spalte links ist `contents`, `order` stellt die Teile um (Video, Titel,
          Rückmeldung, Eckdaten, Reiter, Rest). Ab lg zwei Spalten, die je für sich scrollen. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain [@media(width<64rem)_and_(min-height:32rem)]:scroll-pb-20 max-lg:gap-4 max-lg:bg-white lg:flex-row lg:overflow-hidden">
        <div className="contents lg:flex lg:w-[55%] lg:flex-col lg:gap-5 lg:overflow-y-auto lg:border-r lg:border-neutral/60 lg:bg-white lg:p-6">
          {adminComment && (
            <p className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm leading-relaxed text-orange-900 max-lg:order-3 max-lg:mx-5 sm:max-lg:mx-6">
              <strong>Rückmeldung:</strong> {adminComment}
            </p>
          )}

          <h2 className={`font-montserrat text-xl font-bold leading-tight break-words max-lg:order-2 max-lg:pt-1 ${PAD_X}`}>
            {drill.title}
          </h2>

          {/* Unter lg klebt das Video oben, außer im Querformat mit wenig Höhe: dort scrollt es mit */}
          <div className="relative top-0 aspect-video w-full shrink-0 overflow-hidden rounded-2xl bg-black max-lg:order-1 max-lg:z-10 max-lg:rounded-none [@media(width<64rem)_and_(min-height:32rem)]:sticky [@media(width<64rem)_and_(max-height:32rem)]:max-h-[calc(100dvh-6.5rem)]">
            {drill.videoUrl ? (
              <CustomVideoPlayer title={drill.title} videoUrl={drill.videoUrl} posterImage={drill.posterImage} />
            ) : (
              <p className="flex h-full flex-col items-center justify-center gap-2 text-sm text-white/80">
                <Film size={28} aria-hidden />
                Kein Video hinterlegt
              </p>
            )}
          </div>

          <p className={`text-sm text-slate max-lg:order-4 ${PAD_X}`}>
            {[
              `${drill.duration} Min`,
              `${drill.players} Spieler`,
              ...ALL_SUBCATEGORIES.filter(({ value }) => drill.subcategories.includes(value)).map(({ label }) => label),
            ].join(", ")}
          </p>

          <div className={`flex flex-col gap-5 max-lg:order-6 ${PAD_X}`}>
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

          {/* Unter lg: Autor ans Ende */}
          <div className="flex flex-wrap items-center justify-between gap-3 max-lg:contents">
            <AuthorCard author={drill.author} className={`max-lg:order-7 ${PAD_X}`} />
            {!isNarrow && playlistSelector}
          </div>
        </div>

        <DrillTabs drill={drill} className="max-lg:order-5" />

        {/* Hauptaktion, klebt unten am Rand des Scrollbereichs */}
        {isNarrow && playlistSelector && (
          <div className="bottom-0 z-10 order-8 border-t border-neutral/60 bg-white p-3 [@media(min-height:32rem)]:sticky">
            {playlistSelector}
          </div>
        )}
      </div>
    </DrillDialog>
  );
}

function AuthorCard({ author, className }: { author: Drill["author"]; className: string }) {
  return (
    <div className={`flex min-w-0 items-center gap-3 ${className}`}>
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

/** Schwebt unter dem Knopf (die Knöpfe stehen oben in der Kopfzeile), damit nichts springt. Bleibt leer als Live-Region im Baum. */
function ButtonMessage({ children }: { children: string }) {
  return (
    <span
      role="status"
      className="absolute right-0 top-full z-20 mt-1 w-max max-w-40 rounded-lg bg-navy px-2.5 py-1.5 text-xs font-semibold text-white empty:p-0"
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
        className={`flex size-11 items-center justify-center rounded-xl transition-colors hover:bg-ice ${FOCUS_RING} ${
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
        className={`flex size-11 items-center justify-center rounded-xl text-slate transition-colors hover:bg-ice hover:text-primary ${FOCUS_RING}`}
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
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0 text-primary" aria-hidden>
        {icon}
      </span>
      <div className="min-w-0 leading-relaxed">
        <h3 className="text-sm font-bold">{title}</h3>
        <p className="break-words text-base">{children}</p>
      </div>
    </div>
  );
}

const TABS = [
  { id: "execution", label: "Ablauf", empty: "Noch kein Ablauf hinterlegt." },
  { id: "keyPoints", label: "Coaching Points", empty: "Noch keine Coaching Points hinterlegt." },
  { id: "mistakes", label: "Fehler", empty: "Noch keine typischen Fehler hinterlegt." },
] as const;

/** Tabs nach WAI-ARIA: Pfeiltasten wechseln, Tab springt in den Inhalt. `className` für die Stellung im Aufrufer. */
export function DrillTabs({ drill, className = "" }: { drill: Pick<Drill, "execution" | "keyPoints" | "mistakes">; className?: string }) {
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
    <div className={`flex flex-col gap-4 p-5 sm:p-6 lg:min-h-0 lg:flex-1 ${className}`}>
      <div
        role="tablist"
        aria-label="Details"
        onKeyDown={handleKeyDown}
        className="-mx-5 flex shrink-0 border-b border-neutral/60 sm:-mx-6"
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
              className={`-mb-px flex flex-auto items-center justify-center border-b-2 px-2 py-2.5 text-sm font-semibold transition-colors ${TOUCH} ${FOCUS_RING} ${
                isActive ? "border-primary text-primary" : "border-transparent text-slate hover:text-navy"
              }`}
            >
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
        className={`rounded-xl text-base leading-relaxed break-words lg:min-h-0 lg:flex-1 lg:overflow-y-auto ${FOCUS_RING}`}
      >
        {drill[active.id].length === 0 ? (
          <p className="py-6 text-slate">{active.empty}</p>
        ) : active.id === "execution" ? (
          <ol className="divide-y divide-neutral/60">
            {drill.execution.map((step, index) => (
              <li key={index} className="flex items-start gap-3 py-3 first:pt-0">
                <span aria-hidden className="w-5 shrink-0 font-semibold tabular-nums text-primary">
                  {index + 1}
                </span>
                <span className="min-w-0">{step}</span>
              </li>
            ))}
          </ol>
        ) : active.id === "keyPoints" ? (
          <ul className="divide-y divide-neutral/60">
            {drill.keyPoints.map((point, index) => (
              <li key={index} className="flex items-start gap-3 py-3 first:pt-0">
                <CheckCircle2 size={20} className="shrink-0 text-emerald-600" aria-hidden />
                <span className="min-w-0">{point}</span>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="divide-y divide-neutral/60">
            {drill.mistakes.map((mistake, index) => (
              <li key={index} className="py-3 first:pt-0">
                <h3 className="mb-1 text-xs font-bold text-red-700">Was passiert</h3>
                <p>{mistake.error}</p>
                {mistake.fix && (
                  <div className="mt-3 border-l-2 border-emerald-600 pl-3">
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
