"use client";

import { useState, useRef, useEffect, useCallback, memo } from "react";
import Image from "next/image";
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  SkipForward, SkipBack, AlertTriangle
} from "lucide-react";

interface CustomVideoPlayerProps {
  videoUrl: string;
  posterImage?: string | null;
}

export const CustomVideoPlayer = memo(function CustomVideoPlayer({ videoUrl, posterImage }: CustomVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const hideControlsTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDragging = useRef(false);
  const rafRef = useRef<number | null>(null);
  
  // NEU: Ref für den Play-State, um Stale Closures in der rAF-Loop zu verhindern
  const isPlayingRef = useRef(false); 

  const [isPlaying, setIsPlaying] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);

  const formatTime = (time: number) => {
    if (isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  // 60fps Smooth Progress Update
  const updateProgress = useCallback(() => {
    if (videoRef.current && !isDragging.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
    
    // HIER nutzen wir die Ref statt dem State!
    if (isPlayingRef.current) {
      rafRef.current = requestAnimationFrame(updateProgress);
    }
  }, []);

  const togglePlay = useCallback(() => {
    if (!videoRef.current || videoError) return;
    
    // HIER nutzen wir ebenfalls die Ref für die aktuelle Entscheidung
    if (isPlayingRef.current) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(() => {
        setVideoError(true);
        setIsPlaying(false);
        isPlayingRef.current = false;
      });
    }
  }, [videoError]);

  const toggleMute = useCallback(() => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  }, []);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current) return;
    const vol = parseFloat(e.target.value);
    videoRef.current.volume = vol;
    setVolume(vol);
    setIsMuted(vol === 0);
  };

  const skipTime = (seconds: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.min(
      Math.max(videoRef.current.currentTime + seconds, 0),
      duration
    );
  };

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen();
    }
  }, []);

  const handleSeek = (clientX: number, rect: DOMRect) => {
    if (!videoRef.current) return;
    const pos = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const newTime = pos * videoRef.current.duration;
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime); // Sofortiges UI-Update beim Klick
  };

  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimeout.current) clearTimeout(hideControlsTimeout.current);
    if (isPlaying) {
      hideControlsTimeout.current = setTimeout(() => setShowControls(false), 3000);
    }
  }, [isPlaying]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Verhindert, dass Leertaste scrollt, wenn der Player fokussiert ist
      const target = e.target as HTMLElement;
      const isPlayerFocused = containerRef.current?.contains(target);
      
      if (!isPlayerFocused && e.key !== "f") return; // 'f' für Fullscreen immer erlauben, Rest nur wenn Fokus im Player

      const video = videoRef.current;
      if (!video) return;

      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowLeft":
          e.preventDefault();
          video.currentTime = Math.max(video.currentTime - 5, 0);
          break;
        case "ArrowRight":
          e.preventDefault();
          video.currentTime = Math.min(video.currentTime + 5, video.duration || 0);
          break;
        case "f":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "m":
          e.preventDefault();
          video.muted = !video.muted;
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePlay, toggleFullscreen]);

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Video events & rAF Loop
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onDurationChange = () => setDuration(video.duration);
    
    const onPlay = () => {
      isPlayingRef.current = true;  // Ref updaten
      setIsPlaying(true);           // State für UI updaten
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(updateProgress);
    };
    
    const onPause = () => {
      isPlayingRef.current = false; // Ref updaten
      setIsPlaying(false);          // State für UI updaten
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    
    const onVolumeChange = () => {
      setIsMuted(video.muted);
      setVolume(video.volume);
    };

    video.addEventListener("durationchange", onDurationChange);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("volumechange", onVolumeChange);

    return () => {
      video.removeEventListener("durationchange", onDurationChange);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("volumechange", onVolumeChange);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [updateProgress]);

  // Dynamische globale Drag-Listener (Performance!)
  useEffect(() => {
    if (!isDragging.current) return;

    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!progressRef.current || !videoRef.current) return;
      const rect = progressRef.current.getBoundingClientRect();
      const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const newTime = pos * videoRef.current.duration;
      
      // Video leicht zurücksetzen, aber nicht neu puffern während drag
      videoRef.current.currentTime = newTime; 
      setCurrentTime(newTime); // UI direkt updaten für smooth scrubbing
    };

    const handleGlobalTouchMove = (e: TouchEvent) => {
      if (!progressRef.current || !videoRef.current) return;
      const touch = e.touches[0];
      const rect = progressRef.current.getBoundingClientRect();
      const pos = Math.max(0, Math.min(1, (touch.clientX - rect.left) / rect.width));
      const newTime = pos * videoRef.current.duration;
      
      videoRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    };

    const handleEnd = () => {
      isDragging.current = false;
    };

    document.addEventListener("mousemove", handleGlobalMouseMove);
    document.addEventListener("mouseup", handleEnd);
    document.addEventListener("touchmove", handleGlobalTouchMove);
    document.addEventListener("touchend", handleEnd);

    return () => {
      document.removeEventListener("mousemove", handleGlobalMouseMove);
      document.removeEventListener("mouseup", handleEnd);
      document.removeEventListener("touchmove", handleGlobalTouchMove);
      document.removeEventListener("touchend", handleEnd);
    };
  }, [isDragging.current]); // Abhängig vom Drag-Status

  if (videoError) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-white relative">
        {posterImage && (
          <Image
            src={posterImage}
            alt="Poster"
            fill
            sizes="100vw"
            className="object-cover opacity-30"
            unoptimized={posterImage.startsWith("http")}
          />
        )}
        <div className="relative z-10 flex flex-col items-center bg-black/60 p-6 rounded-2xl backdrop-blur-md">
          <AlertTriangle size={32} className="mb-3 text-red-500" />
          <p className="text-sm font-medium text-slate-200">Video konnte nicht geladen werden</p>
        </div>
      </div>
    );
  }

  const progressPercentage = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-black group flex items-center justify-center overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
    >
      <video
        ref={videoRef}
        src={videoUrl}
        poster={posterImage || undefined}
        playsInline
        preload="metadata"
        className="w-full h-full object-contain cursor-pointer"
        onClick={togglePlay}
        onError={() => setVideoError(true)}
        tabIndex={0} // Für Keyboard Focus
      />

      {/* Center Play Button */}
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 pointer-events-none">
          <button
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            className="w-20 h-20 bg-white/90 rounded-full flex items-center justify-center hover:bg-white hover:scale-110 transition-transform shadow-2xl pointer-events-auto"
            aria-label="Play"
          >
            <Play size={32} className="text-[#1E5AA8] fill-current ml-1" />
          </button>
        </div>
      )}

      {/* Bottom Control Bar */}
      <div
        className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent px-4 pt-12 pb-3 transition-opacity duration-300 ${
          showControls || !isPlaying ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        // WICHTIG: Bubbling stoppen! Sonst pausiert Klick auf Controls das Video
        onClick={(e) => e.stopPropagation()} 
      >
        {/* Progress Bar */}
        <div
          ref={progressRef}
          className="w-full h-1.5 bg-white/30 rounded-full cursor-pointer mb-3 group/progress hover:h-2.5 transition-all"
          onMouseDown={(e) => {
            isDragging.current = true;
            handleSeek(e.clientX, e.currentTarget.getBoundingClientRect());
          }}
          onTouchStart={(e) => {
            isDragging.current = true;
            const touch = e.touches[0];
            const rect = e.currentTarget.getBoundingClientRect();
            handleSeek(touch.clientX, rect);
          }}
          role="slider"
          aria-label="Video-Position"
          aria-valuemin={0}
          aria-valuemax={duration || 0}
          aria-valuenow={currentTime}
          aria-valuetext={`${formatTime(currentTime)} von ${formatTime(duration)}`}
          tabIndex={0}
        >
          <div
            className="h-full bg-[#1E5AA8] rounded-full relative"
            style={{ width: `${progressPercentage}%` }}
          >
            <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-3 h-3 bg-[#1E5AA8] rounded-full opacity-0 group-hover/progress:opacity-100 transition-opacity shadow-md" />
          </div>
        </div>

        <div className="flex items-center justify-between text-white">
          {/* Left Controls */}
          <div className="flex items-center gap-4">
            <button onClick={togglePlay} className="hover:text-[#1E5AA8] transition-colors" aria-label={isPlaying ? "Pause" : "Play"}>
              {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            </button>
            <button onClick={() => skipTime(-10)} className="hover:text-[#1E5AA8] transition-colors hidden sm:block" aria-label="10 Sekunden zurück">
              <SkipBack size={18} />
            </button>
            <button onClick={() => skipTime(10)} className="hover:text-[#1E5AA8] transition-colors hidden sm:block" aria-label="10 Sekunden vor">
              <SkipForward size={18} />
            </button>

            <div className="flex items-center gap-2 group/vol">
              <button onClick={toggleMute} className="hover:text-[#1E5AA8] transition-colors" aria-label={isMuted ? "Ton an" : "Ton aus"}>
                {isMuted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-0 group-hover/vol:w-16 transition-all duration-300 h-1 cursor-pointer accent-[#1E5AA8] opacity-0 group-hover/vol:opacity-100 sm:opacity-100 sm:w-16"
                aria-label="Lautstärke"
              />
            </div>

            <span className="text-xs font-medium tracking-wide">
              {formatTime(currentTime)} <span className="text-white/50">/ {formatTime(duration)}</span>
            </span>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-4">
            <button onClick={toggleFullscreen} className="hover:text-[#1E5AA8] transition-colors" aria-label={isFullscreen ? "Vollbild verlassen" : "Vollbild"}>
              {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});