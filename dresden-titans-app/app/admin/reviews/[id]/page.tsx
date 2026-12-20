import Link from "next/link";
import { ArrowLeft, Ban, Clock, Film, Swords, Target, Users } from "lucide-react";
import { getReviewHistory } from "@/features/admin/actions/admin";
import { getDrillById } from "@/features/drills/actions/drills";
import { reviewColumnOf } from "@/features/admin/review";
import { ALL_SUBCATEGORIES, CATEGORY_LABELS } from "@/features/drills/labels";
import { ReviewPanel } from "@/features/admin/components/ReviewPanel";
import { DrillAuthorLine, LevelBadge } from "@/features/drills/components/DrillCardParts";
import { DrillTabs, InfoBox, MetaBadge } from "@/features/drills/components/DrillDetailModal";
import { DrillStatusBadge } from "@/features/drills/components/DrillStatusBadge";
import { EmptyState } from "@/features/drills/components/EmptyState";
import { ErrorState } from "@/features/drills/components/ErrorState";
import { CustomVideoPlayer } from "@/features/drills/components/video/CustomVideoPlayer";

export const metadata = { title: "Drill prüfen | Coaches Vault" };

const dateFormat = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeZone: "Europe/Berlin" });

export default async function AdminReviewPage({ params }: PageProps<"/admin/reviews/[id]">) {
  const { id } = await params;
  const [result, review] = await Promise.all([getDrillById(id), getReviewHistory(id)]);

  if (!result.success && (result.code === "NOT_FOUND" || result.code === "INVALID_INPUT")) return <DrillMissing />;
  if (!result.success) return <ErrorState message={result.error} />;
  if (!review.success) return <ErrorState message={review.error} />;

  const { drill, status, adminComment } = result;
  if (!reviewColumnOf(status)) return <DrillMissing />; // Entwurf, noch nicht eingereicht

  return (
    <div className="page-container text-navy">
      <Link
        href="/admin/reviews"
        className="mb-4 inline-flex items-center gap-1.5 rounded-lg max-lg:min-h-11 pointer-coarse:min-h-11 text-sm font-bold text-primary outline-none hover:text-navy focus-visible:ring-[3px] focus-visible:ring-primary/40"
      >
        <ArrowLeft size={16} aria-hidden /> Zur Übersicht
      </Link>

      <div className="flex flex-col gap-6 md:grid md:items-start lg:grid-cols-[minmax(0,1fr)_360px]">
        <article className="flex flex-col gap-5 rounded-2xl border border-neutral/60 bg-white p-5 sm:p-6">
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
            {drill.videoUrl ? (
              <CustomVideoPlayer title={drill.title} videoUrl={drill.videoUrl} posterImage={drill.posterImage} />
            ) : (
              <p className="flex h-full flex-col items-center justify-center gap-2 text-sm text-white/80">
                <Film size={28} aria-hidden />
                Kein Video hinterlegt
              </p>
            )}
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <DrillStatusBadge status={status} />
              <span className="rounded-lg border border-navy bg-navy px-2.5 py-1 text-xs font-bold text-white">
                {CATEGORY_LABELS[drill.category]}
              </span>
              <LevelBadge level={drill.level} />
            </div>
            <h1 className="break-words font-montserrat text-xl font-bold leading-tight">{drill.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate">
              <DrillAuthorLine author={drill.author} />
              <span>eingereicht am {dateFormat.format(new Date(drill.createdAt))}</span>
            </div>
          </div>

          <ul aria-label="Eckdaten" className="flex flex-wrap gap-2">
            <MetaBadge icon={<Clock size={14} />}>{drill.duration} Min</MetaBadge>
            <MetaBadge icon={<Users size={14} />}>{drill.players}</MetaBadge>
            {ALL_SUBCATEGORIES.filter(({ value }) => drill.subcategories.includes(value)).map(({ value, label }) => (
              <MetaBadge key={value} icon={<Swords size={14} />}>
                {label}
              </MetaBadge>
            ))}
          </ul>

          <InfoBox icon={<Target size={16} />} title="Ziel">
            {drill.objective}
          </InfoBox>
          {drill.constraints && (
            <InfoBox icon={<Ban size={16} />} title="Einschränkungen">
              {drill.constraints}
            </InfoBox>
          )}
          {drill.description && (
            <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate">{drill.description}</p>
          )}

          {/* Die Tabs bringen eigenen Innenabstand mit */}
          <div className="-mx-5 -mb-5 border-t border-neutral/60 sm:-mx-6 sm:-mb-6">
            <DrillTabs drill={drill} />
          </div>
        </article>

        <ReviewPanel drillId={drill.id} status={status} lastComment={adminComment} history={review.history} />
      </div>
    </div>
  );
}

function DrillMissing() {
  return (
    <EmptyState
      title="Drill nicht gefunden"
      text="Er wurde gelöscht oder noch nicht eingereicht."
      action={{ href: "/admin/reviews", label: "Zur Übersicht" }}
    />
  );
}
