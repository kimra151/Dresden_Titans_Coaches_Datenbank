import { drillsCsv, analyticsUrlSchema } from "@/features/admin/analytics";
import { getAnalytics } from "@/features/admin/admin-analytics";

// Das Admin-Layout gilt nicht für Route Handler, die Prüfung steckt in getAnalytics.
// Der Pfad darf nicht auf .csv enden, weil proxy.ts solche Adressen auslässt.
export async function GET(request: Request) {
  const { days } = analyticsUrlSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  const result = await getAnalytics(Number(days));
  if (!result.success) {
    return new Response(result.error, { status: result.denied ? 403 : 500, headers: { "Cache-Control": "private, no-store" } });
  }
  return new Response(drillsCsv(result.drills), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="auswertung-drills-${result.firstDay}-bis-${result.lastDay}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
