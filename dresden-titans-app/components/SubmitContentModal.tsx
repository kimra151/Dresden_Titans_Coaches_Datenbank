"use client";

import { useState, useRef, useCallback } from "react";
import {
  X, UploadCloud, FileVideo, Plus, Trash2,
  ChevronRight, ChevronLeft, CheckCircle2, AlertCircle,
  Loader2, Check
} from "lucide-react";

import { getPresignedUrl } from "@/lib/actions/uploadFileToR2";
import { createDrill } from "@/lib/actions/drills";
import { CATEGORIES, LEVELS, SUBCATEGORIES, createDrillSchema } from "@/lib/validations/drill";
import type { CreateDrillInput } from "@/lib/validations/drill";
import type { CreateDrillResult } from "@/lib/actions/drills";

interface SubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MAX_FILE_SIZE_MB = 500;
const ALLOWED_VIDEO_TYPES = [
  "video/mp4", "video/quicktime", "video/webm",
  "video/x-matroska", "video/avi",
];

export default function SubmitContentModal({ isOpen, onClose }: SubmitModalProps) {
  const [activeTab, setActiveTab] = useState<"upload" | "submissions">("upload");
  const [step, setStep] = useState(1);
  const [dragActive, setDragActive] = useState(false);

  // Upload States
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form States
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [selectedSubCats, setSelectedSubCats] = useState<string[]>([]); // NEU: Array für Multi-Select
  const [level, setLevel] = useState("");
  const [description, setDescription] = useState("");
  const [keyPoints, setKeyPoints] = useState<string[]>([""]);
  const [constraints, setConstraints] = useState("");

  // ═══════════════════════════════════════════════════════════
  // DRAG & DROP
  // ═══════════════════════════════════════════════════════════

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  }, []);

  const validateFile = (selectedFile: File): string | null => {
    if (!ALLOWED_VIDEO_TYPES.includes(selectedFile.type)) {
      return "Bitte lade nur Videodateien (MP4, MOV, WebM) hoch.";
    }
    if (selectedFile.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      return `Datei zu groß. Maximum: ${MAX_FILE_SIZE_MB}MB.`;
    }
    return null;
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      const droppedFile = e.dataTransfer.files[0];
      const error = validateFile(droppedFile);
      if (error) { setUploadError(error); setFile(null); }
      else { setFile(droppedFile); setUploadError(null); }
    }
  }, []);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files?.[0]) {
      const selectedFile = e.target.files[0];
      const error = validateFile(selectedFile);
      if (error) { setUploadError(error); setFile(null); }
      else { setFile(selectedFile); setUploadError(null); }
    }
  }, []);

  // ═══════════════════════════════════════════════════════════
  // FORM HANDLER
  // ═══════════════════════════════════════════════════════════

  const handleAddPoint = useCallback(() => setKeyPoints((prev) => [...prev, ""]), []);
  const handleRemovePoint = useCallback((index: number) => {
    setKeyPoints((prev) => {
      const newPoints = [...prev];
      newPoints.splice(index, 1);
      return newPoints.length ? newPoints : [""];
    });
  }, []);

  const updateKeyPoint = useCallback((index: number, value: string) => {
    setKeyPoints((prev) => {
      const newPoints = [...prev];
      newPoints[index] = value;
      return newPoints;
    });
  }, []);

  // NEU: Multi-Select Toggle für Sub-Kategorien
  const toggleSubCategory = (sub: string) => {
    setSelectedSubCats(prev => 
      prev.includes(sub) ? prev.filter(s => s !== sub) : [...prev, sub]
    );
  };

  // ═══════════════════════════════════════════════════════════
  // UPLOAD & DB-SPEICHERUNG
  // ═══════════════════════════════════════════════════════════

  const resetForm = () => {
    setFile(null);
    setStep(1);
    setUploadSuccess(false);
    setUploadError(null);
    setFieldErrors(null);
    setTitle("");
    setCategory("");
    setSelectedSubCats([]); // NEU: Reset
    setLevel("");
    setDescription("");
    setKeyPoints([""]);
    setConstraints("");
  };

  const handleUpload = async () => {
    if (!file) {
      setUploadError("Bitte wähle zuerst ein Video aus.");
      setStep(1);
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    setFieldErrors(null);

    try {
      const { success, uploadUrl, fileUrl, error } = await getPresignedUrl(
        file.name,
        file.type,
        file.size
      );

      if (!success || !uploadUrl) {
        throw new Error(error || "Fehler beim Generieren der Upload-URL.");
      }

      const uploadResponse = await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });

      if (!uploadResponse.ok) {
        throw new Error("Upload zu Cloudflare fehlgeschlagen.");
      }

      const dbData: CreateDrillInput = {
        title: title.trim(),
        category: category as CreateDrillInput["category"],
        subcategories: selectedSubCats.length > 0 ? selectedSubCats as CreateDrillInput["subcategories"] : undefined, // NEU
        level: level as CreateDrillInput["level"],
        objective: description.trim(),
        videoUrl: fileUrl!,
        keyPoints: keyPoints.map((p) => p.trim()).filter((p) => p.length > 0),
        constraints: constraints.trim() || null,
        duration: "10 Min",
        players: "Ab 2 Spielern",
      };

      const clientValidation = createDrillSchema.safeParse(dbData);
      if (!clientValidation.success) {
        const errors = clientValidation.error.flatten().fieldErrors;
        setFieldErrors(errors);
        const firstError = Object.values(errors)[0]?.[0];
        throw new Error(firstError || "Bitte überprüfe deine Eingaben.");
      }

      const dbResult: CreateDrillResult = await createDrill(dbData);

      if (!dbResult.success) {
        if (dbResult.fieldErrors) {
          setFieldErrors(dbResult.fieldErrors);
          const firstError = Object.values(dbResult.fieldErrors)[0]?.[0];
          throw new Error(firstError || dbResult.error || "Validierungsfehler");
        }
        throw new Error(dbResult.error || "Speichern in der Datenbank fehlgeschlagen.");
      }

      setUploadSuccess(true);

      setTimeout(() => {
        resetForm();
        onClose();
      }, 2000);

    } catch (error: unknown) {
      console.error("Upload/Save Fehler:", error);
      const message = error instanceof Error ? error.message : "Ein unerwarteter Fehler ist aufgetreten.";
      setUploadError(message);
    } finally {
      setIsUploading(false);
    }
  };

  const getFieldError = (field: string): string | undefined => {
    return fieldErrors?.[field]?.[0];
  };

  const canProceedToStep2 = file && title.trim().length >= 3 && category && level;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-navy/60 backdrop-blur-sm animate-in fade-in duration-300"
        onClick={!isUploading ? onClose : undefined}
      />

      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300 max-h-[90vh]">
        {!isUploading && (
          <button
            onClick={onClose}
            className="absolute top-5 right-5 z-20 w-8 h-8 bg-slate-100 hover:bg-slate-200 rounded-full flex items-center justify-center text-slate-500 transition-colors"
          >
            <X size={18} />
          </button>
        )}

        <div className="px-8 pt-8 pb-0 border-b border-slate-100 shrink-0">
          <h2 className="text-2xl font-bold text-navy mb-6">Inhalt teilen</h2>
          <div className="flex gap-6 text-[14px] font-semibold">
            <button
              onClick={() => !isUploading && setActiveTab("upload")}
              className={`pb-3 border-b-2 transition-all ${activeTab === "upload" ? "border-primary text-navy" : "border-transparent text-slate-400 hover:text-slate-600"}`}
            >
              Neuer Upload
            </button>
            <button
              onClick={() => !isUploading && setActiveTab("submissions")}
              className={`pb-3 border-b-2 transition-all ${activeTab === "submissions" ? "border-primary text-navy" : "border-transparent text-slate-400 hover:text-slate-600"}`}
            >
              Meine Uploads
            </button>
          </div>
        </div>

        {activeTab === "upload" ? (
          <div className="flex flex-col overflow-hidden">
            <div className="w-full h-1 bg-slate-100 shrink-0">
              <div className="h-full bg-primary transition-all duration-500 ease-out" style={{ width: step === 1 ? "50%" : "100%" }} />
            </div>

            <div className="overflow-y-auto p-8 scrollbar-hide">
              {(uploadError || fieldErrors) && (
                <div className="mb-6 bg-red-50 text-red-600 border border-red-200 p-4 rounded-xl flex gap-3 text-[13px] animate-in fade-in">
                  <AlertCircle size={18} className="shrink-0" />
                  <div>
                    <p className="font-semibold">{uploadError}</p>
                    {fieldErrors && Object.keys(fieldErrors).length > 0 && (
                      <ul className="mt-1 list-disc list-inside text-[12px]">
                        {Object.entries(fieldErrors).map(([field, errors]) => (
                          <li key={field}>{errors[0]}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {/* ── SCHRITT 1 ── */}
              {step === 1 && (
                <div className="space-y-6 animate-in slide-in-from-left-4 duration-300">
                  <div className="bg-ice/50 border border-primary/20 p-4 rounded-xl flex gap-3 text-slate-600 text-[13px] leading-relaxed">
                    <AlertCircle size={18} className="text-primary shrink-0 mt-0.5" />
                    <p>
                      <strong>Qualitäts-Check:</strong> Teile Drills, die innovativ sind oder einen klaren Fokus haben. Lade keine Standard-Korbleger-Lines hoch.
                    </p>
                  </div>

                  {/* Drag & Drop Zone */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">Video Datei *</label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="video/mp4,video/quicktime,video/webm"
                      className="hidden"
                      onChange={handleChange}
                    />
                    <div
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`w-full border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                        dragActive ? "border-primary bg-ice" :
                        file ? "border-emerald-500 bg-emerald-50" : "border-slate-200 hover:border-primary/50 hover:bg-slate-50"
                      }`}
                    >
                      {file ? (
                        <>
                          <div className="w-12 h-12 bg-emerald-100 rounded-full shadow-sm flex items-center justify-center text-emerald-600 mb-3">
                            <FileVideo size={24} />
                          </div>
                          <p className="text-[14px] font-bold text-emerald-700 mb-1 truncate max-w-[250px]">{file.name}</p>
                          <p className="text-[12px] text-emerald-600/70">{(file.size / (1024 * 1024)).toFixed(2)} MB • Klicken zum Ändern</p>
                        </>
                      ) : (
                        <>
                          <div className="w-12 h-12 bg-white rounded-full shadow-sm flex items-center justify-center text-primary mb-3">
                            <UploadCloud size={24} />
                          </div>
                          <p className="text-[14px] font-semibold text-navy mb-1">Klicken oder Video hierher ziehen</p>
                          <p className="text-[12px] text-slate-400">MP4, MOV oder WebM (Max 500MB)</p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Titel */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">Titel des Drills *</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="z.B. Euro Step Finishing unter Kontakt"
                      className={`w-full px-4 py-3 bg-slate-50 border rounded-xl text-[14px] focus:bg-white focus:ring-4 outline-none transition-all ${
                        getFieldError("title") ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-cyan focus:ring-cyan/10"
                      }`}
                    />
                    {getFieldError("title") && <p className="mt-1 text-[11px] text-red-500">{getFieldError("title")}</p>}
                  </div>

                  {/* Kategorie & Level */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">Kategorie *</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className={`w-full px-4 py-3 bg-slate-50 border rounded-xl text-[14px] text-slate-700 focus:bg-white focus:ring-4 outline-none transition-all appearance-none cursor-pointer ${
                          getFieldError("category") ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-cyan focus:ring-cyan/10"
                        }`}
                      >
                        <option value="">Auswählen...</option>
                        {CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat.replace(/_/g, " ")}</option>)}
                      </select>
                      {getFieldError("category") && <p className="mt-1 text-[11px] text-red-500">{getFieldError("category")}</p>}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">Team / Level *</label>
                      <select
                        value={level}
                        onChange={(e) => setLevel(e.target.value)}
                        className={`w-full px-4 py-3 bg-slate-50 border rounded-xl text-[14px] text-slate-700 focus:bg-white focus:ring-4 outline-none transition-all appearance-none cursor-pointer ${
                          getFieldError("level") ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-cyan focus:ring-cyan/10"
                        }`}
                      >
                        <option value="">Auswählen...</option>
                        {LEVELS.map((lvl) => <option key={lvl} value={lvl}>{lvl.replace(/_/g, " - ")}</option>)}
                      </select>
                      {getFieldError("level") && <p className="mt-1 text-[11px] text-red-500">{getFieldError("level")}</p>}
                    </div>
                  </div>

                  {/* NEU: Multi-Select Sub-Kategorien (Pills) */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                      Spielformen (Sub-Kategorien)
                    </label>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {SUBCATEGORIES.map((sub) => {
                        const isSelected = selectedSubCats.includes(sub);
                        return (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => toggleSubCategory(sub)}
                            className={`px-3.5 py-2 rounded-lg text-[13px] font-bold border transition-all duration-200 ${
                              isSelected
                                ? "bg-ice text-primary border-primary/40 shadow-sm"
                                : "bg-slate-50 text-slate-500 border-slate-200 hover:border-slate-300 hover:bg-slate-100"
                            }`}
                          >
                            {sub.replace(/_/g, " ")}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400">
                      Optional: Wähle alle Spielformen, die in diesem Drill vorkommen können.
                    </p>
                  </div>
                </div>
              )}

              {/* ── SCHRITT 2 ── */}
              {step === 2 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">Beschreibung & Zielsetzung *</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Erkläre kurz den Ablauf und was mit diesem Drill primär trainiert wird..."
                      className={`w-full h-24 px-4 py-3 bg-slate-50 border rounded-xl text-[14px] focus:bg-white focus:ring-4 outline-none transition-all resize-none ${
                        getFieldError("objective") ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-cyan focus:ring-cyan/10"
                      }`}
                    />
                    {getFieldError("objective") && <p className="mt-1 text-[11px] text-red-500">{getFieldError("objective")}</p>}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">Key Coaching Points *</label>
                    <div className="space-y-3">
                      {keyPoints.map((point, index) => (
                        <div key={index} className="flex gap-2">
                          <div className="flex-1 relative">
                            <CheckCircle2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" />
                            <input
                              type="text"
                              value={point}
                              onChange={(e) => updateKeyPoint(index, e.target.value)}
                              placeholder={`Coaching Point ${index + 1}`}
                              className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 border rounded-xl text-[14px] focus:bg-white focus:ring-4 outline-none transition-all ${
                                getFieldError("keyPoints") ? "border-red-300 focus:border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-cyan focus:ring-cyan/10"
                              }`}
                            />
                          </div>
                          {keyPoints.length > 1 && (
                            <button
                              onClick={() => handleRemovePoint(index)}
                              className="w-11 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    {getFieldError("keyPoints") && <p className="mt-1 text-[11px] text-red-500">{getFieldError("keyPoints")}</p>}
                    <button
                      onClick={handleAddPoint}
                      className="mt-3 flex items-center gap-1.5 text-[12px] font-bold text-primary hover:text-navy transition-colors"
                    >
                      <Plus size={14} /> Weiteren Punkt hinzufügen
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2">Constraint Ideas</label>
                    <textarea
                      value={constraints}
                      onChange={(e) => setConstraints(e.target.value)}
                      placeholder="Welche Constraints können Trainer anwenden, um die Übung zu skalieren?"
                      className="w-full h-20 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-[14px] focus:bg-white focus:border-cyan focus:ring-4 focus:ring-cyan/10 outline-none transition-all resize-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* ── MODAL FOOTER ── */}
            <div className="px-8 py-5 border-t border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
              {step === 1 ? (
                <button onClick={onClose} disabled={isUploading} className="px-5 py-2.5 text-[14px] font-semibold text-slate-500 hover:text-slate-800 transition-colors disabled:opacity-50">
                  Abbrechen
                </button>
              ) : (
                <button onClick={() => setStep(1)} disabled={isUploading} className="flex items-center gap-1 px-5 py-2.5 text-[14px] font-semibold text-slate-500 hover:text-navy transition-colors disabled:opacity-50">
                  <ChevronLeft size={16} /> Zurück
                </button>
              )}

              {step === 1 ? (
                <button
                  onClick={() => setStep(2)}
                  disabled={!canProceedToStep2}
                  className="flex items-center gap-1 px-6 py-2.5 bg-navy hover:bg-primary text-white text-[14px] font-bold rounded-xl transition-colors shadow-lg shadow-navy/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Weiter <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  onClick={handleUpload}
                  disabled={isUploading || uploadSuccess}
                  className={`flex items-center gap-2 px-6 py-2.5 text-white text-[14px] font-bold rounded-xl transition-all shadow-lg ${
                    uploadSuccess ? "bg-emerald-500 shadow-emerald-500/20" : "bg-primary hover:bg-navy shadow-primary/20"
                  } disabled:opacity-80 disabled:cursor-not-allowed`}
                >
                  {isUploading ? (
                    <><Loader2 size={16} className="animate-spin" /> Upload läuft...</>
                  ) : uploadSuccess ? (
                    <><Check size={16} /> Erfolgreich hochgeladen!</>
                  ) : (
                    <><UploadCloud size={16} /> In die Vault hochladen</>
                  )}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-slate-500 flex flex-col items-center justify-center h-64">
            <FileVideo size={32} className="text-slate-300 mb-3" />
            <p>Du hast noch keine Videos hochgeladen.</p>
          </div>
        )}
      </div>
    </div>
  );
}