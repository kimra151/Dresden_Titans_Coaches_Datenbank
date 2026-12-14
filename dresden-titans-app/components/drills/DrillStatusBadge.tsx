import type { ReactNode } from "react";
import { Clock, PencilLine, CheckCircle2, XCircle, Search, RotateCcw } from "lucide-react";
import type { DrillStatus } from "@prisma/client"; // type-only → nichts im Bundle

// Record erzwingt Vollständigkeit: Ein neuer Status ohne Eintrag bricht den Build
export const STATUS_BADGE: Record<DrillStatus, { label: string; icon: ReactNode; className: string }> = {
  DRAFT:              { label: "Entwurf",        icon: <PencilLine size={10} />,   className: "bg-slate-100 text-slate-600" },
  PENDING:            { label: "Warteschlange",  icon: <Clock size={10} />,        className: "bg-amber-100 text-amber-700" },
  IN_REVIEW:          { label: "In Prüfung",     icon: <Search size={10} />,       className: "bg-blue-100 text-blue-700" },
  REVISION_REQUESTED: { label: "Überarbeitung",  icon: <RotateCcw size={10} />,    className: "bg-orange-100 text-orange-700" },
  APPROVED:           { label: "Freigegeben",    icon: <CheckCircle2 size={10} />, className: "bg-emerald-100 text-emerald-700" },
  REJECTED:           { label: "Abgelehnt",      icon: <XCircle size={10} />,      className: "bg-red-100 text-red-700" },
};

export function DrillStatusBadge({ status }: { status: DrillStatus }) {
  const badge = STATUS_BADGE[status];
  return (
    <span className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold ${badge.className}`}>
      {badge.icon} {badge.label}
    </span>
  );
}
