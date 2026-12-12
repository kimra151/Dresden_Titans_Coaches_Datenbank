"use client";

import { useState, useEffect, useTransition } from "react";
import { DndContext, DragEndEvent, useDraggable, useDroppable } from "@dnd-kit/core";
import { Video, X, CheckCircle2, XCircle, RefreshCw, Eye, Edit3, Loader2 } from "lucide-react";
import { getReviewQueue, updateReviewStatus, saveAdminNotes } from "@/lib/actions/admin";
import { motion, AnimatePresence } from "framer-motion";

export function AdminReviewQueue() {
  const [drills, setDrills] = useState<any[]>([]);
  const [selectedDrill, setSelectedDrill] = useState<any | null>(null);
  const [isPending, startTransition] = useTransition();
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectComment, setRejectComment] = useState("");

  useEffect(() => {
    getReviewQueue().then(res => {
      if (res.success && res.data) setDrills(res.data);
    });
  }, []);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const drillId = active.id as string;
    const targetColumn = over.id as string;

    // Optimistic UI: Karte sofort verschieben
    setDrills(prev => prev.map(d => d.id === drillId ? { ...d, status: targetColumn } : d));

    startTransition(async () => {
      await updateReviewStatus(drillId, targetColumn);
    });
  };

  const handleApprove = (id: string) => {
    startTransition(async () => {
      await updateReviewStatus(id, "APPROVED");
      setDrills(prev => prev.filter(d => d.id !== id)); // Aus Queue entfernen
      setSelectedDrill(null);
    });
  };

  const handleReject = (id: string) => {
    if (!rejectComment) return;
    startTransition(async () => {
      await updateReviewStatus(id, "REJECTED", rejectComment);
      setDrills(prev => prev.filter(d => d.id !== id));
      setSelectedDrill(null);
      setRejectMode(false);
      setRejectComment("");
    });
  };

  const columns = [
    { id: "PENDING", title: "Wartet auf Review", color: "bg-amber-100 text-amber-700" },
    { id: "IN_REVIEW", title: "In Prüfung", color: "bg-blue-100 text-blue-700" },
    { id: "REVISION_REQUESTED", title: "Überarbeitung angefordert", color: "bg-purple-100 text-purple-700" },
    { id: "REJECTED", title: "Abgelehnt", color: "bg-red-100 text-red-700" },
  ];

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {columns.map((col) => (
          <Column key={col.id} col={col} drills={drills.filter(d => d.status === col.id)} onSelect={setSelectedDrill} />
        ))}
      </div>

      {/* Side Panel für Details */}
      <AnimatePresence>
        {selectedDrill && (
          <motion.div 
            initial={{ x: "100%" }} 
            animate={{ x: 0 }} 
            exit={{ x: "100%" }} 
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed top-0 right-0 h-full w-full md:w-[500px] bg-white shadow-2xl border-l border-neutral z-50 flex flex-col"
          >
            {/* Panel Header */}
            <div className="p-6 border-b border-neutral/60 flex justify-between items-center">
              <h3 className="font-bold text-navy truncate">{selectedDrill.title}</h3>
              <button onClick={() => { setSelectedDrill(null); setRejectMode(false); }} className="p-2 hover:bg-ice rounded-lg text-muted">
                <X size={18} />
              </button>
            </div>

            {/* Panel Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Video Preview Stub */}
              <div className="aspect-video bg-navy rounded-xl flex items-center justify-center text-white/50 text-sm">
                <Eye size={24} className="mr-2" /> Video-Vorschau (R2 URL)
              </div>

              {/* Objective */}
              <div>
                <h4 className="text-[11px] font-bold text-slate uppercase tracking-wider mb-2">Beschreibung</h4>
                <p className="text-sm text-slate bg-ice/30 p-3 rounded-lg border border-neutral/60">{selectedDrill.objective || "Keine Beschreibung"}</p>
              </div>

              {/* Admin Notes */}
              <div>
                <h4 className="text-[11px] font-bold text-slate uppercase tracking-wider mb-2">Interne Notizen</h4>
                <textarea 
                  defaultValue={selectedDrill.adminNotes || ""} 
                  onBlur={(e) => startTransition(() => saveAdminNotes(selectedDrill.id, e.target.value))}
                  placeholder="Notieren für den Staff..."
                  className="w-full p-3 bg-white border border-neutral rounded-lg text-sm outline-none focus:border-primary"
                />
              </div>

              {/* Reject Form */}
              {rejectMode && (
                <div className="bg-red-50 border border-red-200 p-4 rounded-xl space-y-2">
                  <label className="text-[11px] font-bold text-red-700 uppercase tracking-wider">Ablehnungsgrund (Pflicht)</label>
                  <textarea 
                    value={rejectComment} 
                    onChange={(e) => setRejectComment(e.target.value)} 
                    rows={3} 
                    className="w-full p-2 bg-white border border-red-300 rounded-lg text-sm outline-none focus:border-red-500"
                  />
                  <button onClick={() => handleReject(selectedDrill.id)} disabled={!rejectComment || isPending} className="w-full py-2 bg-red-500 text-white text-sm font-bold rounded-lg hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2">
                    {isPending ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />} Endgültig Ablehnen
                  </button>
                </div>
              )}
            </div>

            {/* Panel Footer Actions */}
            {!rejectMode && (
              <div className="p-6 border-t border-neutral/60 bg-ice/30 flex gap-3">
                <button 
                  onClick={() => startTransition(() => updateReviewStatus(selectedDrill.id, "IN_REVIEW"))} 
                  className="flex-1 py-2.5 bg-white border border-neutral text-slate text-sm font-bold rounded-xl hover:bg-ice flex items-center justify-center gap-2"
                >
                  <Eye size={14} /> In Prüfung
                </button>
                <button 
                  onClick={() => startTransition(() => updateReviewStatus(selectedDrill.id, "REVISION_REQUESTED"))} 
                  className="flex-1 py-2.5 bg-purple-500 text-white text-sm font-bold rounded-xl hover:bg-purple-600 flex items-center justify-center gap-2"
                >
                  <RefreshCw size={14} /> Überarbeitung
                </button>
                <button 
                  onClick={() => setRejectMode(true)} 
                  className="flex-1 py-2.5 bg-red-500 text-white text-sm font-bold rounded-xl hover:bg-red-600 flex items-center justify-center gap-2"
                >
                  <XCircle size={14} /> Ablehnen
                </button>
                <button 
                  onClick={() => handleApprove(selectedDrill.id)} 
                  disabled={isPending} 
                  className="flex-1 py-2.5 bg-emerald-500 text-white text-sm font-bold rounded-xl hover:bg-emerald-600 flex items-center justify-center gap-2"
                >
                  {isPending ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />} Freigeben
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </DndContext>
  );
}

// Drag & Drop Column Component
function Column({ col, drills, onSelect }: { col: any; drills: any[]; onSelect: (drill: any) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id });

  return (
    <div 
      ref={setNodeRef} 
      className={`bg-ice/30 rounded-2xl border ${isOver ? "border-primary border-2" : "border-neutral/60"} flex flex-col min-h-[400px]`}
    >
      <div className="p-4 flex items-center justify-between border-b border-neutral/60">
        <h3 className="font-bold text-navy text-sm">{col.title}</h3>
        <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${col.color}`}>{drills.length}</span>
      </div>
      <div className="p-3 space-y-3 flex-1 overflow-y-auto">
        {drills.map(drill => <DraggableCard key={drill.id} drill={drill} onSelect={onSelect} />)}
      </div>
    </div>
  );
}

// Drag & Drop Card Component
function DraggableCard({ drill, onSelect }: { drill: any; onSelect: (drill: any) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: drill.id });
  
  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    zIndex: 10,
    opacity: isDragging ? 0.5 : 1,
  } : undefined;

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...listeners} 
      {...attributes}
      onClick={() => onSelect(drill)}
      className="bg-white p-3 rounded-xl border border-neutral/60 shadow-sm cursor-pointer hover:border-primary/50 transition-colors group"
    >
      <div className="flex items-start gap-2">
        <div className="w-8 h-8 bg-ice rounded-lg flex items-center justify-center text-muted shrink-0 group-hover:text-primary">
          <Video size={16} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-navy truncate">{drill.title}</p>
          <p className="text-[11px] text-muted">von {drill.author.name}</p>
        </div>
      </div>
    </div>
  );
}