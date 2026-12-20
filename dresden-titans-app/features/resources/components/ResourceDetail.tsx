"use client";

import Link from "next/link";
import { ArrowLeft, Clock, ExternalLink } from "lucide-react";
import { getResource, type ResourceResult } from "@/features/resources/actions/resources";
import { CATEGORY_LABELS, embedUrl, KIND_LABELS, SCOPE_PATHS, scopeOf } from "@/features/resources/resources";
import { ReloadContext, useFresh } from "./fresh";
import { ResourceAdminActions } from "./ResourceAdmin";
import { KIND_ICONS } from "./ResourceCard";
import { SeenButton } from "./SeenButton";

/** Detailseite beider Bereiche. Nur hier lädt ein <iframe>, die Liste sendet nichts an YouTube oder Vimeo. */
export function ResourceDetail({ initial }: { initial: Extract<ResourceResult, { success: true }> }) {
  const [result, reload] = useFresh<ResourceResult>(initial, initial.resource.id, () => getResource(initial.resource.id));
  const { resource, canManage } = result.success ? result : initial;
  const { id, kind, category, title, description, source, duration, url, seen } = resource;
  const scope = scopeOf(kind);
  const embed = embedUrl(url);
  const Icon = KIND_ICONS[kind];

  return (
    <article className="mx-auto max-w-4xl pb-16">
      <Link
        href={SCOPE_PATHS[scope]}
        className="mb-4 -ml-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-slate outline-none hover:text-navy focus-visible:ring-[3px] focus-visible:ring-primary/40"
      >
        <ArrowLeft size={16} aria-hidden /> Zurück zur Liste
      </Link>

      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate">
          <Icon size={18} className="text-primary" aria-hidden />
          <span>{KIND_LABELS[kind]}</span>
          <span aria-hidden>·</span>
          <span>{CATEGORY_LABELS[category]}</span>
          {duration && (
            <>
              <span aria-hidden>·</span>
              <span className="flex items-center gap-1">
                <Clock size={12} aria-hidden />
                {duration} Min
              </span>
            </>
          )}
        </div>
        {canManage && (
          <ReloadContext value={reload}>
            <ResourceAdminActions resource={resource} scope={scope} redirectTo={SCOPE_PATHS[scope]} />
          </ReloadContext>
        )}
      </div>

      <h1 className="mb-2 font-montserrat text-xl font-bold text-navy break-words md:text-3xl">{title}</h1>
      {source && <p className="mb-4 text-base text-slate">{source}</p>}
      {description && <p className="mb-6 max-w-[70ch] whitespace-pre-line text-base leading-relaxed text-slate">{description}</p>}

      {embed && (
        <iframe
          src={embed}
          title={title}
          loading="lazy"
          allowFullScreen
          allow="encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          className="mb-6 aspect-video w-full rounded-2xl border border-neutral/60 bg-navy"
        />
      )}

      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
        {url && !embed && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-bold text-white outline-none hover:bg-primary focus-visible:ring-[3px] focus-visible:ring-primary/40"
          >
            <ExternalLink size={16} aria-hidden /> Öffnen<span className="sr-only"> (neuer Tab)</span>
          </a>
        )}
        {kind === "CLINIC" && <SeenButton id={id} seen={seen} />}
      </div>
    </article>
  );
}
