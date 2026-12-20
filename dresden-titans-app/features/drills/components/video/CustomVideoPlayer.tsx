"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  Captions,
  CaptionsOff,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from "lucide-react";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5];
const SKIP_SECONDS = 5;
const HIDE_CONTROLS_MS = 3000;
const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-cyan";

/** Alles, was den angezeigten Zustand ändern kann */
const VIDEO_EVENTS = [
  "play", "pause", "waiting", "playing", "canplay", "seeking", "seeked", "timeupdate",
  "durationchange", "volumechange", "ratechange", "loadstart", "error",
];

interface CustomVideoPlayerProps {
  /** Name des Players für Screenreader */
  title: string;
  videoUrl: string;
  posterImage?: string | null;
  /** Deutsche Untertitel als WebVTT. Liegen sie auf einer anderen Domain, muss diese CORS für Video und Datei erlauben. */
  captionsUrl?: string | null;
}

function formatTime(time: number) {
  const seconds = Math.floor(time);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * Das <video> ist die einzige Quelle des Zustands: Knöpfe und Tasten ändern nur das Element,
 * `sync` liest es danach aus. So stimmt die Anzeige auch bei Medientasten oder Bild-im-Bild.
 */
export function CustomVideoPlayer({ title, videoUrl, posterImage, captionsUrl }: CustomVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const seekRef = useRef<HTMLInputElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const tapOnlyShowsControls = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [time, setTime] = useState(0); // ganze Sekunden, den Regler bewegt der Effekt unten
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1); // 0 = stumm
  const [speed, setSpeed] = useState(1);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isActive, setIsActive] = useState(false); // Maus, Finger oder Taste in den letzten Sekunden

  const controlsVisible = isActive || !isPlaying;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const sync = () => {
      setIsPlaying(!video.paused);
      setIsBuffering(!video.paused && video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA);
      setHasError(video.error !== null);
      setTime(Math.floor(video.currentTime));
      // NaN vor dem Laden, Infinity bei manchen Browser-Aufnahmen (WebM)
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
      setVolume(video.muted ? 0 : video.volume);
      setSpeed(video.playbackRate);
      setCaptionsOn(video.textTracks[0]?.mode === "showing");
      if (seekRef.current) seekRef.current.value = String(video.currentTime);
    };
    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === containerRef.current);

    VIDEO_EVENTS.forEach((event) => video.addEventListener(event, sync));
    video.textTracks.addEventListener("change", sync);
    document.addEventListener("fullscreenchange", syncFullscreen);
    // Bei direkten Links lädt das Video schon vor React, diese Events sind dann verpasst
    sync();

    return () => {
      VIDEO_EVENTS.forEach((event) => video.removeEventListener(event, sync));
      video.textTracks.removeEventListener("change", sync);
      document.removeEventListener("fullscreenchange", syncFullscreen);
      clearTimeout(hideTimer.current);
    };
  }, []);

  // timeupdate kommt nur etwa 4-mal pro Sekunde, bei kurzen Clips ruckelt der Regler damit.
  // Direkt am Element, damit nicht 60-mal pro Sekunde neu gerendert wird.
  useEffect(() => {
    if (!isPlaying) return;
    let frame = requestAnimationFrame(function tick() {
      if (seekRef.current && videoRef.current) seekRef.current.value = String(videoRef.current.currentTime);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [isPlaying]);

  const showControls = useCallback(() => {
    setIsActive(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setIsActive(false), HIDE_CONTROLS_MS);
  }, []);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    showControls();
    // Abgelehnt wird auch Harmloses, z. B. schnelles Pausieren. Ladefehler meldet das error-Event.
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  function seekTo(seconds: number) {
    const video = videoRef.current;
    if (video) video.currentTime = Math.min(Math.max(seconds, 0), duration || Infinity);
  }

  function skip(seconds: number) {
    if (videoRef.current) seekTo(videoRef.current.currentTime + seconds);
  }

  function changeVolume(value: number) {
    const video = videoRef.current;
    if (!video) return;
    video.volume = value;
    video.muted = value === 0;
  }

  function toggleMute() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    // Regler stand auf 0: sonst wäre der Ton an und trotzdem nichts zu hören
    if (!video.muted && video.volume === 0) video.volume = 1;
  }

  function changeSpeed(value: number | undefined) {
    if (videoRef.current && value) videoRef.current.playbackRate = value;
  }

  function toggleCaptions() {
    const track = videoRef.current?.textTracks[0];
    if (track) track.mode = track.mode === "showing" ? "hidden" : "showing";
  }

  function toggleFullscreen() {
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      return;
    }
    // iPhone: Vollbild gibt es dort nur für das Video selbst, auch als Ausweg, wenn der Browser ablehnt.
    // isFullscreen bleibt dann false: Den Zustand verwaltet der native Player, das Video pausiert beim Verlassen von selbst.
    const enterVideoFullscreen = () =>
      (videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.();
    if (container.requestFullscreen) container.requestFullscreen().catch(enterVideoFullscreen);
    else enterVideoFullscreen();
  }

  function retry() {
    containerRef.current?.focus(); // der Knopf verschwindet gleich
    videoRef.current?.load();
  }

  // Gilt nur mit Fokus im Player, damit Tasten auf der übrigen Seite normal bleiben
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    showControls();
    const target = event.target as HTMLElement;
    // Browser-Kürzel wie Cmd+F und die Tasten der Auswahlliste in Ruhe lassen
    if (hasError || event.metaKey || event.ctrlKey || event.altKey || target.matches("select")) return;
    // Leertaste löst fokussierte Knöpfe aus, Pfeile stellen den Lautstärkeregler
    if (event.key === " " && target.closest("button")) return;
    if (event.key.startsWith("Arrow") && target.matches("[data-volume]")) return;

    const action = {
      " ": togglePlay,
      k: togglePlay,
      m: toggleMute,
      f: toggleFullscreen,
      c: toggleCaptions,
      arrowleft: () => skip(-SKIP_SECONDS),
      arrowright: () => skip(SKIP_SECONDS),
      "<": () => changeSpeed(SPEEDS[SPEEDS.indexOf(speed) - 1]),
      ">": () => changeSpeed(SPEEDS[SPEEDS.indexOf(speed) + 1]),
    }[event.key.toLowerCase()];
    if (!action) return;
    event.preventDefault();
    // Gehaltene Tasten spulen weiter, sollen aber nicht ständig umschalten
    if (!event.repeat || event.key.startsWith("Arrow")) action();
  }

  function handleVideoPointerDown(event: PointerEvent) {
    // Wie gewohnt am Handy: Der erste Tipp holt nur die Bedienleiste hervor
    tapOnlyShowsControls.current = event.pointerType === "touch" && !controlsVisible;
  }

  function handleVideoClick() {
    if (!tapOnlyShowsControls.current) togglePlay();
    tapOnlyShowsControls.current = false;
  }

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={`Video: ${title}`}
      tabIndex={-1} // Ein Klick ins Video gibt ihm den Fokus, danach gehen die Tasten
      onKeyDown={handleKeyDown}
      onPointerMove={showControls}
      onPointerDown={showControls}
      onMouseLeave={() => setIsActive(false)}
      className={`relative h-full w-full overflow-hidden bg-black outline-none ${controlsVisible ? "" : "cursor-none"}`}
    >
      <video
        ref={videoRef}
        // iPhones zeigen ohne Poster nur Schwarz, mit Startzeit das erste Bild
        src={posterImage ? videoUrl : `${videoUrl}#t=0.001`}
        poster={posterImage || undefined}
        crossOrigin={captionsUrl ? "anonymous" : undefined}
        playsInline
        preload="metadata"
        onPointerDown={handleVideoPointerDown}
        onClick={handleVideoClick}
        className={`h-full w-full object-contain [&::-webkit-media-text-track-container]:transition-transform ${
          controlsVisible ? "[&::-webkit-media-text-track-container]:-translate-y-24" : ""
        }`}
      >
        {captionsUrl && <track kind="captions" src={captionsUrl} srcLang="de" label="Deutsch" />}
      </video>

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {/* Nur Zeichen: Der Klick landet im Video, für Tastatur und Screenreader gibt es die Leiste */}
        {!isPlaying && !hasError && (
          <span aria-hidden className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-primary sm:h-20 sm:w-20">
            <Play size={32} className="ml-1 fill-current" />
          </span>
        )}
        <span role="status">
          {isBuffering && !hasError && (
            <>
              <Loader2 size={48} className="animate-spin text-white drop-shadow-lg" aria-hidden />
              <span className="sr-only">Video lädt</span>
            </>
          )}
        </span>
      </div>

      {hasError ? (
        <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/90 p-4 text-center text-sm text-white">
          <AlertTriangle size={32} className="text-red-400" aria-hidden />
          <p className="font-medium">Video konnte nicht geladen werden</p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-bold text-cyan underline underline-offset-4">
            <button type="button" onClick={retry} className={`inline-flex min-h-11 items-center rounded-md px-2 ${FOCUS_RING}`}>
              Erneut versuchen
            </button>
            <a href={videoUrl} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center rounded-md px-2 ${FOCUS_RING}`}>
              In neuem Tab öffnen
            </a>
          </div>
        </div>
      ) : (
        <div
          className={`absolute inset-x-0 bottom-0 bg-black/85 px-3 py-1.5 text-white transition-opacity duration-300 has-[:focus-visible]:pointer-events-auto has-[:focus-visible]:opacity-100 sm:px-4 ${
            controlsVisible ? "" : "pointer-events-none opacity-0"
          }`}
        >
          <input
            ref={seekRef}
            type="range"
            min={0}
            max={duration}
            step="any"
            defaultValue={0}
            onChange={(event) => seekTo(event.target.valueAsNumber)}
            aria-label="Video-Position"
            aria-valuetext={`${formatTime(time)} von ${formatTime(duration)}`}
            className={`block h-1.5 w-full max-lg:h-11 pointer-coarse:h-11 cursor-pointer rounded-full accent-cyan ${FOCUS_RING}`}
          />

          <div className="mt-1 flex items-center justify-between">
            <div className="flex items-center sm:gap-1">
              <ControlButton label={isPlaying ? "Pause" : "Abspielen"} shortcut="K" onClick={togglePlay}>
                {isPlaying ? <Pause size={20} className="fill-current" /> : <Play size={20} className="fill-current" />}
              </ControlButton>
              <ControlButton label={`${SKIP_SECONDS} Sekunden zurück`} shortcut="←" onClick={() => skip(-SKIP_SECONDS)} className="hidden sm:flex">
                <RotateCcw size={18} />
              </ControlButton>
              <ControlButton label={`${SKIP_SECONDS} Sekunden vor`} shortcut="→" onClick={() => skip(SKIP_SECONDS)} className="hidden sm:flex">
                <RotateCw size={18} />
              </ControlButton>
              <ControlButton label={volume === 0 ? "Ton an" : "Ton aus"} shortcut="M" onClick={toggleMute}>
                {volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </ControlButton>
              {/* Nur mit Maus: Handys und Tablets haben Lautstärketasten, iOS ignoriert den Wert sogar */}
              <input
                type="range"
                data-volume
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(event) => changeVolume(event.target.valueAsNumber)}
                aria-label="Lautstärke"
                aria-valuetext={`${Math.round(volume * 100)} %`}
                className={`hidden h-1 w-16 cursor-pointer rounded-full accent-cyan sm:pointer-fine:block ${FOCUS_RING}`}
              />
              <span className="ml-1.5 whitespace-nowrap text-xs font-medium tabular-nums">
                {formatTime(time)} <span className="hidden text-white/70 sm:inline">/ {formatTime(duration)}</span>
              </span>
            </div>

            <div className="flex items-center sm:gap-1">
              <select
                value={speed}
                onChange={(event) => changeSpeed(Number(event.target.value))}
                aria-label="Geschwindigkeit"
                title="Geschwindigkeit (< und >)"
                className={`cursor-pointer rounded-lg bg-transparent py-2 text-xs font-bold max-lg:min-h-11 max-lg:w-16 pointer-coarse:min-h-11 pointer-coarse:w-16 max-md:text-base hover:text-cyan ${FOCUS_RING}`}
              >
                {SPEEDS.map((value) => (
                  <option key={value} value={value} className="bg-white text-navy">
                    {String(value).replace(".", ",")}×
                  </option>
                ))}
              </select>
              {captionsUrl && (
                <ControlButton label="Untertitel" shortcut="C" onClick={toggleCaptions} pressed={captionsOn}>
                  {captionsOn ? <Captions size={20} /> : <CaptionsOff size={20} />}
                </ControlButton>
              )}
              <ControlButton label={isFullscreen ? "Vollbild verlassen" : "Vollbild"} shortcut="F" onClick={toggleFullscreen}>
                {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
              </ControlButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface ControlButtonProps {
  label: string;
  shortcut: string;
  onClick: () => void;
  pressed?: boolean;
  className?: string;
  children: ReactNode;
}

function ControlButton({ label, shortcut, onClick, pressed, className = "", children }: ControlButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={`${label} (${shortcut})`}
      className={`flex items-center justify-center rounded-lg p-2 max-lg:size-11 pointer-coarse:size-11 transition-colors hover:text-cyan ${FOCUS_RING} ${className}`}
    >
      {children}
    </button>
  );
}
