import { notFound } from "next/navigation";
import { getResource } from "@/features/resources/actions/resources";
import { scopeOf } from "@/features/resources/resources";
import { ErrorState } from "@/features/drills/components/ErrorState";
import { ResourceDetail } from "@/features/resources/components/ResourceDetail";

export const metadata = { title: "Fortbildungen | Coaches Vault" };

export default async function Page({ params }: PageProps<"/masterclasses/[id]">) {
  const result = await getResource((await params).id);
  if (!result.success) return result.code === "NOT_FOUND" ? notFound() : <ErrorState message={result.error} />;
  // Falsche Art: Fortbildungen gibt es nur unter /masterclasses, alles andere nur unter /resources
  if (scopeOf(result.resource.kind) !== "masterclasses") notFound();
  return <ResourceDetail initial={result} />;
}
