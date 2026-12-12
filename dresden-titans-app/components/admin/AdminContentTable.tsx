"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Trash2, RotateCcw, Check, X, ChevronLeft, ChevronRight, Edit3, CheckCircle2 } from "lucide-react";
import { getAdminDrills, inlineUpdateDrill, batchUpdateDrillStatus, softDeleteDrills, restoreDrills } from "@/lib/actions/admin";
import { CATEGORIES, LEVELS } from "@/lib/validations/drill";

export function AdminContentTable() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [drills, setDrills] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1, page: 1 });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<{ title: string; category: string; level: string }>({ title: "", category: "", level: "" });

  const page = Number(searchParams.get("page") || 1);
  const status = searchParams.get("status") || "";
  const category = searchParams.get("category") || "";
  const search = searchParams.get("search") || "";
  const sortBy = searchParams.get("sortBy") || "createdAt";
  const sortOrder = searchParams.get("sortOrder") || "desc";
  const showTrashed = searchParams.get("trashed") === "true";

  // Daten laden bei Filter-/Seitenwechsel
  useEffect(() => {
    const fetchData = async () => {
      const res = await getAdminDrills({ page, limit: 10, status, category, search, sortBy, sortOrder, showTrashed });
      if (res.success && res.data) {
        setDrills(res.data);
        setPagination(res.pagination!);
      }
    };
    fetchData();
  }, [page, status, category, search, sortBy, sortOrder, showTrashed]);

  const updateUrl = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page"); // Reset page on filter change
    router.push(`/admin/content?${params.toString()}`);
  };

  const toggleSort = (field: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (sortBy === field && sortOrder === "asc") {
      params.set("sortOrder", "desc");
    } else {
      params.set("sortBy", field);
      params.set("sortOrder", "asc");
    }
    router.push(`/admin/content?${params.toString()}`);
  };

  const handleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === drills.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(drills.map(d => d.id)));
  };

  const startEdit = (drill: any) => {
    setEditingId(drill.id);
    setEditData({ title: drill.title, category: drill.category, level: drill.level });
  };

  const saveEdit = () => {
    if (!editingId) return;
    startTransition(async () => {
      await inlineUpdateDrill(editingId, "title", editData.title);
      await inlineUpdateDrill(editingId, "category", editData.category);
      await inlineUpdateDrill(editingId, "level", editData.level);
      setEditingId(null);
      // Update local state instantly
      setDrills(prev => prev.map(d => d.id === editingId ? { ...d, ...editData } : d));
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-neutral/60 shadow-sm overflow-hidden">
      
      {/* Filter Bar */}
      <div className="p-4 border-b border-neutral/60 flex flex-wrap items-center gap-3 bg-ice/30">
        <input 
          type="text" 
          placeholder="Suche..." 
          defaultValue={search}
          onChange={(e) => updateUrl("search", e.target.value)}
          className="px-4 py-2 text-sm bg-white border border-neutral rounded-lg outline-none focus:border-primary w-48"
        />
        <select value={status} onChange={(e) => updateUrl("status", e.target.value)} className="px-4 py-2 text-sm bg-white border border-neutral rounded-lg outline-none focus:border-primary">
          <option value="">Alle Status</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <select value={category} onChange={(e) => updateUrl("category", e.target.value)} className="px-4 py-2 text-sm bg-white border border-neutral rounded-lg outline-none focus:border-primary">
          <option value="">Alle Kategorien</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => updateUrl("trashed", showTrashed ? "" : "true")} className={`px-3 py-2 text-xs font-bold rounded-lg flex items-center gap-1.5 ${showTrashed ? "bg-navy text-white" : "bg-white border border-neutral text-slate"}`}>
            <Trash2 size={14} /> {showTrashed ? "Papierkorb aktiv" : "Papierkorb"}
          </button>
        </div>
      </div>

      {/* Batch Action Bar */}
      {selectedIds.size > 0 && (
        <div className="p-3 bg-navy text-white flex items-center justify-between text-sm animate-in slide-in-from-top-4 duration-300">
          <span className="font-bold">{selectedIds.size} ausgewählt</span>
          <div className="flex gap-2">
            {!showTrashed && (
              <>
                <button onClick={() => startTransition(() => batchUpdateDrillStatus(Array.from(selectedIds), "APPROVED"))} className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 rounded-md text-xs font-bold flex items-center gap-1">
                  <Check size={12} /> Freigeben
                </button>
                <button onClick={() => startTransition(() => softDeleteDrills(Array.from(selectedIds)))} className="px-3 py-1.5 bg-red-500 hover:bg-red-600 rounded-md text-xs font-bold flex items-center gap-1">
                  <Trash2 size={12} /> Löschen
                </button>
              </>
            )}
            {showTrashed && (
              <button onClick={() => startTransition(() => restoreDrills(Array.from(selectedIds)))} className="px-3 py-1.5 bg-primary hover:bg-cyan rounded-md text-xs font-bold flex items-center gap-1">
                <RotateCcw size={12} /> Wiederherstellen
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tabelle */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-ice/50 border-b border-neutral/60 text-muted">
            <tr>
              <th className="p-3 w-10"><input type="checkbox" checked={selectedIds.size === drills.length && drills.length > 0} onChange={handleSelectAll} /></th>
              <th className="p-3 text-left cursor-pointer hover:text-navy" onClick={() => toggleSort("title")}>Titel</th>
              <th className="p-3 text-left hidden md:table-cell">Author</th>
              <th className="p-3 text-left cursor-pointer hover:text-navy" onClick={() => toggleSort("category")}>Kategorie</th>
              <th className="p-3 text-left cursor-pointer hover:text-navy" onClick={() => toggleSort("status")}>Status</th>
              <th className="p-3 text-left hidden lg:table-cell cursor-pointer hover:text-navy" onClick={() => toggleSort("views")}>Views</th>
              <th className="p-3 text-right">Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {drills.map((drill) => (
              <tr key={drill.id} className="border-b border-neutral/40 hover:bg-ice/20 transition-colors">
                <td className="p-3"><input type="checkbox" checked={selectedIds.has(drill.id)} onChange={() => handleSelect(drill.id)} /></td>
                
                {/* Inline Edit Title */}
                <td className="p-3">
                  {editingId === drill.id ? (
                    <input value={editData.title} onChange={(e) => setEditData({...editData, title: e.target.value})} className="w-full px-2 py-1 border border-primary rounded-md outline-none" />
                  ) : (
                    <span className="font-bold text-navy">{drill.title}</span>
                  )}
                </td>
                
                <td className="p-3 text-slate hidden md:table-cell">{drill.author.name}</td>
                
                {/* Inline Edit Category */}
                <td className="p-3">
                  {editingId === drill.id ? (
                    <select value={editData.category} onChange={(e) => setEditData({...editData, category: e.target.value})} className="px-2 py-1 border border-primary rounded-md outline-none bg-white">
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  ) : (
                    <span className="text-slate">{drill.category}</span>
                  )}
                </td>

                <td className="p-3">
                  <select 
                    value={drill.status} 
                    onChange={(e) => startTransition(() => batchUpdateDrillStatus([drill.id], e.target.value))}
                    className={`px-2 py-1 rounded-md text-xs font-bold border outline-none cursor-pointer
                      ${drill.status === "APPROVED" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : ""}
                      ${drill.status === "PENDING" ? "bg-amber-50 text-amber-700 border-amber-200" : ""}
                      ${drill.status === "REJECTED" ? "bg-red-50 text-red-700 border-red-200" : ""}
                    `}
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </td>

                <td className="p-3 text-muted hidden lg:table-cell">{drill.views}</td>
                
                <td className="p-3 text-right">
                  {editingId === drill.id ? (
                    <button onClick={saveEdit} disabled={isPending} className="p-1.5 bg-primary text-white rounded-md hover:bg-navy">
                      <CheckCircle2 size={16} />
                    </button>
                  ) : (
                    <div className="flex justify-end gap-2">
                      {!showTrashed && (
                        <button onClick={() => startEdit(drill)} className="p-1.5 text-muted hover:text-primary hover:bg-ice rounded-md">
                          <Edit3 size={16} />
                        </button>
                      )}
                      <button onClick={() => router.push(`/drills/${drill.id}`)} className="px-2 py-1 text-xs font-bold text-primary hover:text-navy">
                        Review
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="p-4 flex items-center justify-between border-t border-neutral/60 text-sm text-muted">
        <span>Seite {pagination.page} von {pagination.totalPages} (Total: {pagination.total})</span>
        <div className="flex gap-2">
          <button 
            disabled={page <= 1} 
            onClick={() => updateUrl("page", String(page - 1))}
            className="p-2 rounded-md hover:bg-ice disabled:opacity-30 disabled:cursor-not-allowed border border-neutral"
          >
            <ChevronLeft size={16} />
          </button>
          <button 
            disabled={page >= pagination.totalPages} 
            onClick={() => updateUrl("page", String(page + 1))}
            className="p-2 rounded-md hover:bg-ice disabled:opacity-30 disabled:cursor-not-allowed border border-neutral"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}