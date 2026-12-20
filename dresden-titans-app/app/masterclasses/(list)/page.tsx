import { ResourcePage } from "@/features/resources/components/ResourcePage";

export const metadata = { title: "Fortbildungen | Coaches Vault" };

export default function Page({ searchParams }: PageProps<"/masterclasses">) {
  return <ResourcePage scope="masterclasses" searchParams={searchParams} />;
}
