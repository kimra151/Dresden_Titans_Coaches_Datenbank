import Link from "next/link";
import { BookOpen, Check, Clock, FileText, GraduationCap, Play, Wrench, type LucideIcon } from "lucide-react";
import type { ResourceKind } from "@prisma/client";
import type { ResourceItem } from "@/lib/actions/resources";
import { CATEGORY_LABELS, cardTarget, scopeOf } from "@/lib/resources";
import { CARD_CLASS, cardDelay } from "@/components/drills/DrillCardParts";
import { ResourceAdminActions } from "./ResourceAdmin";

export const KIND_ICONS: Record<ResourceKind, LucideIcon> = {
  TOOL: Wrench,
  VIDEO: Play,
  PAPER: FileText,
  BOOK: BookOpen,
  CLINIC: GraduationCap,
};

interface ResourceCardProps {
  resource: ResourceItem;
  index: number;
  canManage: boolean;
}

/** Die ganze Karte ist ein Link über den Titel (::after). Die Pflegeknöpfe liegen daneben, nie darin. */
export function ResourceCard({ resource, index, canManage }: ResourceCardProps) {
  const { title, kind, category, description, source, duration, seen } = resource;
  const Icon = KIND_ICONS[kind];
  const target = cardTarget(resource);
  // Auf /resources steht der Abschnittstitel (h2) darüber, bei Fortbildungen nicht
  const Title = kind === "CLINIC" ? "h2" : "h3";
  const linkClass = "outline-none after:absolute after:inset-0 after:content-['']";

  return (
    <article className={`${CARD_CLASS} flex-col gap-3 p-5 slide-in-from-bottom-2`} style={cardDelay(index)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex size-11 items-center justify-center rounded-xl bg-ice text-primary">
          <Icon size={20} aria-hidden />
        </div>
        {/* Über dem Link der Karte, sonst ließen sich die Knöpfe nicht anklicken */}
        {canManage && (
          <div className="relative z-10 -mr-2 -mt-2">
            <ResourceAdminActions resource={resource} scope={scopeOf(kind)} />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
        <span className="rounded-lg border border-neutral bg-slate-50 px-2.5 py-1 text-slate">{CATEGORY_LABELS[category]}</span>
        {duration && (
          <span className="flex items-center gap-1.5 rounded-lg bg-navy/80 px-2.5 py-1 text-white">
            <Clock size={11} aria-hidden />
            {duration} Min
          </span>
        )}
        {seen && (
          <span className="flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-100 px-2.5 py-1 text-emerald-800">
            <Check size={11} aria-hidden />
            Gesehen
          </span>
        )}
      </div>

      <Title className="font-bold leading-snug text-navy break-words">
        {target?.type === "detail" ? (
          <Link href={target.href} className={linkClass}>
            {title}
          </Link>
        ) : target ? (
          <a href={target.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {title}
            <span className="sr-only"> (öffnet in neuem Tab)</span>
          </a>
        ) : (
          title
        )}
      </Title>
      {description && <p className="line-clamp-3 text-sm leading-relaxed text-slate">{description}</p>}
      {source && <p className="mt-auto text-xs font-semibold text-slate">{source}</p>}
    </article>
  );
}
