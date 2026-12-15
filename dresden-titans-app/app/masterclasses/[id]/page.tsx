import { notFound } from "next/navigation";
import { getResource } from "@/lib/actions/resources";
import { scopeOf } from "@/lib/resources";
import { ErrorState } from "@/components/drills/ErrorState";
import { ResourceDetail } from "@/components/resources/ResourceDetail";

export const metadata = { title: "Fortbildungen | Coaches Vault" };

export default async function Page({ params }: PageProps<"/masterclasses/[id]">) {
  const result = await getResource((await params).id);
  if (!result.success) return result.code === "NOT_FOUND" ? notFound() : <ErrorState message={result.error} />;
  // Falsche Art: Fortbildungen gibt es nur unter /masterclasses, alles andere nur unter /resources
  if (scopeOf(result.resource.kind) !== "masterclasses") notFound();
  return <ResourceDetail initial={result} />;
}
