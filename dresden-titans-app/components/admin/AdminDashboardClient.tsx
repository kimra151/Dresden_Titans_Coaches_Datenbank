"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  Video, Clock, Users, Eye, ArrowRight,
  CheckCircle2, XCircle, Search, RotateCcw,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";
import type { DrillStatus } from "@prisma/client"; // type-only → nichts im Bundle

const COLORS = ["#122657", "#3075a5", "#4ec6f4", "#3d5179", "#838ba1", "#d2d1d2", "#96daf5"];

interface Kpis {
  totalDrills: number;
  pendingReviews: number;
  activeCoaches: number;
  viewsToday: number;
}

interface Submission {
  id: string;
  title: string;
  authorName: string;
  status: DrillStatus;
  createdAtFormatted: string;
}

// FIX #2: ALLE 5 Status-Werte deines Enums — Record erzwingt Vollständigkeit,
// d.h. kommst du mit einem neuen Status, bricht der Build → du vergisst ihn nie.
const STATUS_BADGE: Record<DrillStatus, { label: string; icon: ReactNode; className: string }> = {
  PENDING:            { label: "Warteschlange",  icon: <Clock size={10} />,        className: "bg-amber-100 text-amber-700" },
  IN_REVIEW:          { label: "In Prüfung",     icon: <Search size={10} />,       className: "bg-blue-100 text-blue-700" },
  REVISION_REQUESTED: { label: "Überarbeitung",  icon: <RotateCcw size={10} />,    className: "bg-orange-100 text-orange-700" },
  APPROVED:           { label: "Freigegeben",    icon: <CheckCircle2 size={10} />, className: "bg-emerald-100 text-emerald-700" },
  REJECTED:           { label: "Abgelehnt",      icon: <XCircle size={10} />,      className: "bg-red-100 text-red-700" },
};

export function AdminDashboardClient({
  kpis,
  recentSubmissions,
  categoryStats,
  viewsHistory,
}: {
  kpis: Kpis;
  recentSubmissions: Submission[];
  categoryStats: Array<{ name: string; value: number }>;
  viewsHistory: Array<{ date: string; views: number }>;
}) {
  const hasViewData = viewsHistory.some((d) => d.views > 0);
  const hasCategoryData = categoryStats.length > 0;

  return (
    <div className="mx-auto max-w-[1400px]">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="mb-1 text-3xl font-bold text-navy">Admin Dashboard</h1>
          <p className="text-muted">Zentrale Übersicht über den Coaches Vault.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/admin/reviews"
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-navy"
          >
            <Video size={16} /> Content reviewen
          </Link>
          <Link
            href="/admin/users"
            className="flex items-center justify-center gap-2 rounded-xl border border-neutral bg-white px-4 py-2.5 text-sm font-bold text-navy shadow-sm transition-colors hover:bg-ice"
          >
            <Users size={16} /> User verwalten
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={<Video size={20} />} label="Gesamte Drills" value={kpis.totalDrills} color="bg-navy" />
        <KpiCard icon={<Clock size={20} />} label="Offene Reviews" value={kpis.pendingReviews} color="bg-amber-500" />
        <KpiCard icon={<Users size={20} />} label="Aktive Coaches (30 Tage)" value={kpis.activeCoaches} color="bg-primary" />
        <KpiCard icon={<Eye size={20} />} label="Views heute" value={kpis.viewsToday} color="bg-cyan" />
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Views Chart */}
        <div className="rounded-2xl border border-neutral/60 bg-white p-6 shadow-sm lg:col-span-2">
          <h3 className="mb-6 font-bold text-navy">Video Views (Letzte 7 Tage)</h3>
          <div className="h-[300px] w-full" role="img" aria-label="Balkendiagramm der Video-Views der letzten 7 Tage">
            {hasViewData ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={viewsHistory}>
                  <XAxis dataKey="date" stroke="#838ba1" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis width={32} stroke="#838ba1" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#122657", border: "none",
                      borderRadius: "12px", color: "#fff", fontSize: "12px",
                    }}
                    cursor={{ fill: "rgba(78, 198, 244, 0.1)" }}
                  />
                  <Bar dataKey="views" fill="#3075a5" radius={[8, 8, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartPlaceholder label="Noch keine Views in den letzten 7 Tagen." />
            )}
          </div>
        </div>

        {/* Kategorie Donut */}
        <div className="rounded-2xl border border-neutral/60 bg-white p-6 shadow-sm">
          <h3 className="mb-6 font-bold text-navy">Drills nach Kategorie</h3>
          <div className="flex h-[220px] w-full items-center justify-center" role="img" aria-label="Donut-Diagramm der Drills nach Kategorie">
            {hasCategoryData ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryStats} dataKey="value" nameKey="name"
                    cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}
                  >
                    {categoryStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#122657", border: "none",
                      borderRadius: "8px", color: "#fff", fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <ChartPlaceholder label="Noch keine Drills vorhanden." />
            )}
          </div>

          {hasCategoryData && (
            <ul className="mt-4 space-y-2">
              {categoryStats.slice(0, 6).map((cat, i) => (
                <li key={cat.name} className="flex items-center gap-2 text-xs">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: COLORS[i % COLORS.length] }}
                  />
                  <span className="truncate font-medium text-navy">{cat.name}</span>
                  <span className="ml-auto font-bold text-muted">{cat.value}</span>
                </li>
              ))}
              {categoryStats.length > 6 && (
                <li className="text-xs text-muted">+{categoryStats.length - 6} weitere Kategorien</li>
              )}
            </ul>
          )}
        </div>
      </div>

      {/* Recent Activity Feed */}
      <div className="rounded-2xl border border-neutral/60 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="font-bold text-navy">Letzte Einreichungen</h3>
          <Link href="/admin/reviews" className="flex items-center gap-1 text-sm font-bold text-primary hover:text-navy">
            Alle ansehen <ArrowRight size={14} />
          </Link>
        </div>

        <div className="space-y-3">
          {recentSubmissions.length === 0 && (
            <p className="py-4 text-center text-sm text-muted">Keine neuen Einreichungen.</p>
          )}
          {recentSubmissions.map((sub) => {
            const badge = STATUS_BADGE[sub.status];
            return (
              <div
                key={sub.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-neutral/60 bg-ice/30 p-3 transition-colors hover:bg-ice/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral bg-white text-muted">
                    <Video size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-navy">{sub.title}</p>
                    <p className="text-[11px] text-muted">
                      von {sub.authorName} • {sub.createdAtFormatted}
                    </p>
                  </div>
                </div>

                <span className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold ${badge.className}`}>
                  {badge.icon} {badge.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- Helper ----------

function KpiCard({ icon, label, value, color }: { icon: ReactNode; label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-neutral/60 bg-white p-5 shadow-sm">
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${color}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold leading-tight text-navy">{value.toLocaleString("de-DE")}</p>
        <p className="text-xs font-medium text-muted">{label}</p>
      </div>
    </div>
  );
}

function ChartPlaceholder({ label }: { label: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted">
      <Video size={28} className="opacity-40" />
      <p className="text-sm">{label}</p>
    </div>
  );
}