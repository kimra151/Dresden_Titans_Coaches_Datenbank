"use client";

import { useState, useEffect } from "react";
import { Download, FileText, Loader2, Users, Video, BarChart2 } from "lucide-react";
import { getAnalyticsData } from "@/lib/actions/admin-analytics";
import { SeasonReportPdf } from "./SeasonReportPdf";
import { pdf } from "@react-pdf/renderer";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const COLORS = ["#122657", "#3075a5", "#4ec6f4", "#3d5179", "#838ba1", "#d2d1d2"];

export function AdminAnalytics() {
  const [timeframe, setTimeframe] = useState("month");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getAnalyticsData(timeframe).then(res => {
      if (res.success) setData(res.data);
      setLoading(false);
    });
  }, [timeframe]);

  // CSV Export Logik
  const handleExportCsv = () => {
    if (!data) return;
    
    let csv = "Top Drills\nTitel,Kategorie,Views\n";
    data.topDrills.forEach((d: any) => csv += `"${d.title}",${d.category},${d.views}\n`);
    
    csv += "\nAuthor Ranking\nName,Drills,Total Views\n";
    data.authors.forEach((a: any) => csv += `"${a.name}",${a.drillCount},${a.totalViews}\n`);

    // Download triggern
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `coaches_vault_report_${timeframe}.csv`;
    link.click();
  };

  // PDF Export Logik
  const handleExportPdf = async () => {
    if (!data) return;
    // Generiert das PDF im Hintergrund und gibt ein Blob zurück
    const blob = await pdf(<SeasonReportPdf data={data} timeframe={timeframe} />).toBlob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Saisonbericht_${timeframe}.pdf`;
    link.click();
  };

  if (loading || !data) {
    return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-primary" size={32} /></div>;
  }

  return (
    <div className="space-y-6">
      
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div className="flex gap-2 bg-white p-1 rounded-xl border border-neutral">
          {["today", "week", "month", "season"].map(tf => (
            <button 
              key={tf} 
              onClick={() => setTimeframe(tf)}
              className={`px-4 py-2 text-sm font-bold rounded-lg transition-colors ${timeframe === tf ? "bg-navy text-white" : "text-slate hover:bg-ice"}`}
            >
              {tf === "today" ? "Heute" : tf === "week" ? "Woche" : tf === "month" ? "Monat" : "Saison"}
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <button onClick={handleExportCsv} className="px-4 py-2 bg-white border border-neutral text-navy text-sm font-bold rounded-lg hover:bg-ice flex items-center gap-2">
            <Download size={14} /> CSV Export
          </button>
          <button onClick={handleExportPdf} className="px-4 py-2 bg-primary text-white text-sm font-bold rounded-lg hover:bg-navy flex items-center gap-2 shadow-sm">
            <FileText size={14} /> PDF Bericht
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Top 10 Drills Chart */}
        <div className="bg-white p-6 rounded-2xl border border-neutral/60 shadow-sm">
          <h3 className="font-bold text-navy mb-6 flex items-center gap-2"><Video size={18} /> Top 10 Drills (Views)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topDrills.slice(0, 5)} layout="vertical"> {/* Nur Top 5 für Layout-Gründe */}
                <XAxis type="number" stroke="#838ba1" fontSize={12} hide />
                <YAxis type="category" dataKey="title" stroke="#3d5179" fontSize={11} width={120} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: "rgba(78, 198, 244, 0.1)" }} contentStyle={{ borderRadius: "8px", border: "1px solid #d2d1d2" }} />
                <Bar dataKey="views" fill="#3075a5" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Kategorie Verteilung */}
        <div className="bg-white p-6 rounded-2xl border border-neutral/60 shadow-sm">
          <h3 className="font-bold text-navy mb-6 flex items-center gap-2"><BarChart2 size={18} /> Drills nach Kategorie</h3>
          <div className="h-[300px] flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.categories} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                  {data.categories.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Author Ranking */}
        <div className="bg-white p-6 rounded-2xl border border-neutral/60 shadow-sm">
          <h3 className="font-bold text-navy mb-6 flex items-center gap-2"><Users size={18} /> Author Ranking</h3>
          <div className="space-y-3">
            {data.authors.slice(0, 5).map((author: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-3 bg-ice/30 rounded-lg border border-neutral/60">
                <span className="font-bold text-navy text-sm">{i + 1}. {author.name}</span>
                <div className="text-right text-xs text-muted">
                  <span className="font-bold text-navy">{author.drillCount}</span> Drills | 
                  <span className="font-bold text-primary ml-1">{author.totalViews}</span> Views
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* User Engagement */}
        <div className="bg-white p-6 rounded-2xl border border-neutral/60 shadow-sm">
          <h3 className="font-bold text-navy mb-6 flex items-center gap-2"><Users size={18} /> User Engagement</h3>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
              <p className="text-2xl font-bold text-emerald-600">{data.engagement.active}</p>
              <p className="text-xs text-muted mt-1">Aktive Coaches</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-2xl font-bold text-slate-600">{data.engagement.inactive}</p>
              <p className="text-xs text-muted mt-1">Inaktiv</p>
            </div>
            <div className="p-4 bg-ice rounded-xl border border-cyan/30">
              <p className="text-2xl font-bold text-navy">{data.engagement.total}</p>
              <p className="text-xs text-muted mt-1">Gesamt</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}