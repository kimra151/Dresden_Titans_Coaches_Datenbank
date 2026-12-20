"use client";

import { useId, useState, type DragEvent } from "react";
import { FileVideo, UploadCloud } from "lucide-react";
import { VIDEO_TYPES } from "@/features/drills/validation";
import { useAppSettings } from "@/features/shell/components/AppSettingsContext";
import { ErrorText, LABEL } from "@/features/drills/components/SubmitContentFields";

export interface VideoFieldProps {
  file?: File;
  /** Der Drill hat schon ein Video, ein neues ist freiwillig */
  isSaved: boolean;
  error?: string;
  onFile: (file?: File) => void;
}

export function VideoField({ file, isSaved, error, onFile }: VideoFieldProps) {
  const { maxVideoMB } = useAppSettings();
  const id = useId();
  const [isDragging, setIsDragging] = useState(false);

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setIsDragging(false);
    onFile(event.dataTransfer.files[0]);
  }

  return (
    <div>
      <span id={`${id}-label`} className={LABEL}>
        Video
      </span>
      {/* Ein echtes Dateifeld: Klick, Tastatur und Screenreader gehen ohne eigenen Code */}
      <label
        onDragOver={() => setIsDragging(true)}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={`mt-2 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center transition-colors focus-within:ring-[3px] focus-within:ring-primary/40 ${
          isDragging
            ? "border-primary bg-ice"
            : error
              ? "border-red-500 bg-red-50"
              : file || isSaved
                ? "border-emerald-600 bg-emerald-50"
                : "border-neutral hover:border-primary hover:bg-ice/50"
        }`}
      >
        <input
          type="file"
          accept={VIDEO_TYPES.join(",")}
          aria-labelledby={`${id}-label ${id}-text`}
          aria-required
          aria-invalid={error !== undefined}
          aria-describedby={error && `${id}-error`}
          className="sr-only"
          onChange={(event) => {
            onFile(event.target.files?.[0]);
            event.target.value = ""; // sonst löst dieselbe Datei kein zweites Mal aus
          }}
        />
        {file || isSaved ? (
          <FileVideo size={28} className="text-emerald-700" aria-hidden />
        ) : (
          <UploadCloud size={28} className="text-primary" aria-hidden />
        )}
        <span id={`${id}-text`} role="status" className="max-w-full text-sm">
          {file ? (
            <>
              <span className="block truncate font-bold">{file.name}</span>
              <span className="text-slate">{(file.size / 1024 / 1024).toFixed(1).replace(".", ",")} MB, zum Ändern klicken</span>
            </>
          ) : (
            <>
              <span className="block font-bold">
                {isSaved ? "Das bisherige Video bleibt. Zum Ersetzen klicken." : "Video auswählen oder hierher ziehen"}
              </span>
              <span className="text-slate">MP4, MOV oder WebM, höchstens {maxVideoMB}&nbsp;MB</span>
            </>
          )}
        </span>
      </label>
      {error && <ErrorText id={`${id}-error`}>{error}</ErrorText>}
    </div>
  );
}
