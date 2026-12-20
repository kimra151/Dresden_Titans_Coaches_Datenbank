import Link from "next/link";
import { getMyDrills } from "@/features/drills/actions/drills";
import { ReviseDrillButton } from "./ReviseDrillButton";
import { DrillStatusBadge } from "@/features/drills/components/DrillStatusBadge";

const dateFormat = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeZone: "Europe/Berlin" });

export async function MySubmissions() {
  const { data, error } = await getMyDrills();

  return (
    <section aria-labelledby="submissions-heading" className="-mx-4 bg-white p-4 md:mx-0 md:rounded-2xl md:border md:border-neutral/60 md:p-6 md:shadow-sm">
      <h2 id="submissions-heading" className="font-bold text-navy mb-4">
        Meine Einreichungen{data && ` (${data.length})`}
      </h2>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {data?.length === 0 && <p className="text-sm text-slate">Du hast noch keine Drills eingereicht.</p>}

      <ul className="divide-y divide-neutral/40">
        {data?.map((drill) => (
          <li key={drill.id} className="py-2">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/drills/${drill.id}`} className="block truncate py-3 text-sm font-bold text-navy hover:text-primary">
                  {drill.title}
                </Link>
                <p className="text-xs text-slate">{dateFormat.format(new Date(drill.createdAt))}</p>
              </div>
              <DrillStatusBadge status={drill.status} />
            </div>
            {drill.adminComment && (
              <p className="mt-1 rounded-lg bg-ice/50 px-3 py-2 text-sm text-slate">
                <span className="font-bold text-navy">Rückmeldung:</span> {drill.adminComment}
              </p>
            )}
            {drill.status === "REVISION_REQUESTED" && <ReviseDrillButton drill={drill} feedback={drill.adminComment} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
